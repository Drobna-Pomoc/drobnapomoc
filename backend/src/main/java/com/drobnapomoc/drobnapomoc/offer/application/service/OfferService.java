package com.drobnapomoc.drobnapomoc.offer.application.service;

import com.drobnapomoc.drobnapomoc.offer.application.command.SubmitOfferCommand;
import com.drobnapomoc.drobnapomoc.offer.application.port.in.AcceptLinkOfferUseCase;
import com.drobnapomoc.drobnapomoc.offer.application.port.in.AcceptOfferUseCase;
import com.drobnapomoc.drobnapomoc.offer.application.port.in.AdminAcceptOfferUseCase;
import com.drobnapomoc.drobnapomoc.offer.application.port.in.AdminRejectOfferUseCase;
import com.drobnapomoc.drobnapomoc.offer.application.port.in.CancelSubmittedOffersUseCase;
import com.drobnapomoc.drobnapomoc.offer.application.port.in.GetMyOfferUseCase;
import com.drobnapomoc.drobnapomoc.offer.application.port.in.GetMyServiceRequestOfferUseCase;
import com.drobnapomoc.drobnapomoc.offer.application.port.in.GetOfferUseCase;
import com.drobnapomoc.drobnapomoc.offer.application.port.in.ListLinkOffersUseCase;
import com.drobnapomoc.drobnapomoc.offer.application.port.in.ListMyOffersUseCase;
import com.drobnapomoc.drobnapomoc.offer.application.port.in.ListMyServiceRequestOffersUseCase;
import com.drobnapomoc.drobnapomoc.offer.application.port.in.ListServiceRequestOffersUseCase;
import com.drobnapomoc.drobnapomoc.offer.application.port.in.OfferForAssignmentUseCase;
import com.drobnapomoc.drobnapomoc.offer.application.port.in.RejectLinkOfferUseCase;
import com.drobnapomoc.drobnapomoc.offer.application.port.in.RejectOfferUseCase;
import com.drobnapomoc.drobnapomoc.offer.application.port.in.SubmitOfferUseCase;
import com.drobnapomoc.drobnapomoc.offer.application.port.in.WithdrawOfferUseCase;
import com.drobnapomoc.drobnapomoc.offer.application.port.out.OfferAccessLinkPort;
import com.drobnapomoc.drobnapomoc.offer.application.port.out.OfferContractorPort;
import com.drobnapomoc.drobnapomoc.offer.application.port.out.OfferRepository;
import com.drobnapomoc.drobnapomoc.offer.application.port.out.OfferServiceRequest;
import com.drobnapomoc.drobnapomoc.offer.application.port.out.OfferServiceRequestPort;
import com.drobnapomoc.drobnapomoc.offer.domain.NewOffer;
import com.drobnapomoc.drobnapomoc.offer.domain.Offer;
import com.drobnapomoc.drobnapomoc.offer.domain.OfferStatus;
import com.drobnapomoc.drobnapomoc.offer.domain.event.OfferAcceptedEvent;
import com.drobnapomoc.drobnapomoc.offer.domain.event.OfferSubmittedEvent;
import com.drobnapomoc.drobnapomoc.offer.domain.exception.ActiveOfferAlreadyExistsException;
import com.drobnapomoc.drobnapomoc.offer.domain.exception.ContractorNotApprovedException;
import com.drobnapomoc.drobnapomoc.offer.domain.exception.OfferNotFoundException;
import com.drobnapomoc.drobnapomoc.offer.domain.exception.OfferNotSubmittedException;
import com.drobnapomoc.drobnapomoc.offer.domain.exception.OfferValidationException;
import com.drobnapomoc.drobnapomoc.offer.domain.exception.OwnServiceRequestOfferException;
import com.drobnapomoc.drobnapomoc.offer.domain.exception.ServiceRequestNotOpenException;
import com.drobnapomoc.drobnapomoc.shared.domain.CurrentUserProvider;
import com.drobnapomoc.drobnapomoc.shared.domain.DecisionChannel;
import com.drobnapomoc.drobnapomoc.shared.domain.exception.FieldViolation;
import com.drobnapomoc.drobnapomoc.shared.domain.pagination.Page;
import com.drobnapomoc.drobnapomoc.shared.domain.pagination.PageRequest;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
class OfferService implements
        SubmitOfferUseCase,
        ListMyOffersUseCase,
        GetMyOfferUseCase,
        WithdrawOfferUseCase,
        ListMyServiceRequestOffersUseCase,
        GetMyServiceRequestOfferUseCase,
        AcceptOfferUseCase,
        RejectOfferUseCase,
        ListServiceRequestOffersUseCase,
        GetOfferUseCase,
        AdminAcceptOfferUseCase,
        AdminRejectOfferUseCase,
        OfferForAssignmentUseCase,
        CancelSubmittedOffersUseCase,
        ListLinkOffersUseCase,
        AcceptLinkOfferUseCase,
        RejectLinkOfferUseCase {

    static final String PRICE_NOT_POSITIVE = "Cena musi być większa od zera.";
    static final String START_IN_PAST = "Proponowany termin nie może być w przeszłości.";
    static final String DURATION_OUT_OF_RANGE = "Szacowany czas trwania musi mieścić się między 1 a 1440 minut.";
    static final String MESSAGE_TOO_LONG = "Wiadomość nie może przekraczać 1000 znaków.";

    private static final int MAX_DURATION_MINUTES = 1440;
    private static final int MAX_MESSAGE_LENGTH = 1000;

    private final OfferRepository repository;
    private final OfferServiceRequestPort serviceRequestPort;
    private final OfferContractorPort contractorPort;
    private final OfferAccessLinkPort accessLinkPort;
    private final CurrentUserProvider currentUserProvider;
    private final ApplicationEventPublisher eventPublisher;
    private final Clock clock;

    @Override
    @Transactional
    public Offer submit(final SubmitOfferCommand command) {
        final var now = clock.instant();
        final var contractorId = currentUserProvider.require().id();
        final var normalizedMessage = normalizeMessage(command.message());

        validateSubmit(command, normalizedMessage, now);

        if (!contractorPort.isApproved(contractorId)) {
            throw new ContractorNotApprovedException(contractorId);
        }

        final var request = requireRequest(command.serviceRequestId(), now);
        if (serviceRequestPort.canManageRequest(request.id(), contractorId)) {
            throw new OwnServiceRequestOfferException(request.id(), contractorId);
        }
        if (!request.open()) {
            throw new ServiceRequestNotOpenException(request.id());
        }
        if (repository.hasSubmittedOffer(request.id(), contractorId)) {
            throw new ActiveOfferAlreadyExistsException(request.id(), contractorId);
        }

        final var created = repository.create(new NewOffer(
                request.id(),
                contractorId,
                command.priceMinor(),
                command.proposedStart(),
                command.estimatedDurationMinutes(),
                normalizedMessage
        ));
        eventPublisher.publishEvent(
                new OfferSubmittedEvent(created.id(), created.serviceRequestId(), created.submittedAt()));
        return created;
    }

    @Override
    @Transactional(readOnly = true)
    public Page<Offer> listMine(final @Nullable OfferStatus status, final PageRequest page) {
        return repository.findByContractor(currentUserProvider.require().id(), status, page);
    }

    @Override
    @Transactional(readOnly = true)
    public Offer getMine(final long offerId) {
        return repository.findByIdAndContractor(offerId, currentUserProvider.require().id())
                .orElseThrow(() -> OfferNotFoundException.offer(offerId));
    }

    @Override
    @Transactional
    public Offer withdraw(final long offerId) {
        final var contractorId = currentUserProvider.require().id();
        final var offer = repository.findByIdAndContractor(offerId, contractorId)
                .orElseThrow(() -> OfferNotFoundException.offer(offerId));

        if (!offer.isSubmitted() || !repository.withdraw(offerId, clock.instant())) {
            throw new OfferNotSubmittedException(offerId);
        }

        return reloadOffer(offerId);
    }

    @Override
    @Transactional(readOnly = true)
    public List<Offer> listForMyServiceRequest(final long serviceRequestId) {
        requireOwnedRequest(serviceRequestId, clock.instant());
        return repository.findByRequest(serviceRequestId);
    }

    @Override
    @Transactional(readOnly = true)
    public Offer getForMyServiceRequest(final long serviceRequestId, final long offerId) {
        requireOwnedRequest(serviceRequestId, clock.instant());
        return repository.findByIdAndRequest(offerId, serviceRequestId)
                .orElseThrow(() -> OfferNotFoundException.offer(offerId));
    }

    @Override
    @Transactional
    public Offer accept(final long serviceRequestId, final long offerId) {
        return acceptOffer(serviceRequestId, offerId, DecisionChannel.APP, true);
    }

    @Override
    @Transactional
    public Offer reject(final long serviceRequestId, final long offerId) {
        return rejectOffer(serviceRequestId, offerId, DecisionChannel.APP, true);
    }

    @Override
    @Transactional(readOnly = true)
    public List<Offer> listForServiceRequest(final long serviceRequestId) {
        requireRequest(serviceRequestId, clock.instant());
        return repository.findByRequest(serviceRequestId);
    }

    @Override
    @Transactional(readOnly = true)
    public Offer get(final long offerId) {
        return repository.findById(offerId)
                .orElseThrow(() -> OfferNotFoundException.offer(offerId));
    }

    @Override
    @Transactional
    public Offer adminAccept(final long serviceRequestId, final long offerId) {
        return acceptOffer(serviceRequestId, offerId, DecisionChannel.CONSULTANT, false);
    }

    @Override
    @Transactional
    public Offer adminReject(final long serviceRequestId, final long offerId) {
        return rejectOffer(serviceRequestId, offerId, DecisionChannel.CONSULTANT, false);
    }

    @Override
    @Transactional(readOnly = true)
    public List<Offer> listForLink(final String token) {
        final var grant = accessLinkPort.verifyReviewOffers(token);
        return repository.findByRequest(grant.serviceRequestId()).stream()
                .filter(Offer::isSubmitted)
                .toList();
    }

    @Override
    @Transactional
    public Offer acceptThroughLink(final String token, final long offerId) {
        final var grant = accessLinkPort.verifyReviewOffers(token);
        final var accepted = acceptOffer(grant.serviceRequestId(), offerId, DecisionChannel.LINK, false);
        accessLinkPort.markUsed(grant.tokenId());
        return accepted;
    }

    @Override
    @Transactional
    public Offer rejectThroughLink(final String token, final long offerId) {
        final var grant = accessLinkPort.verifyReviewOffers(token);
        return rejectOffer(grant.serviceRequestId(), offerId, DecisionChannel.LINK, false);
    }

    @Override
    @Transactional
    public boolean cancelAccepted(final long offerId, final Instant now) {
        return repository.cancelAccepted(offerId, now);
    }

    @Override
    @Transactional
    public int cancelSubmittedForRequests(final List<Long> serviceRequestIds, final Instant now) {
        return repository.cancelSubmittedForRequests(serviceRequestIds, now);
    }

    private Offer acceptOffer(
            final long serviceRequestId,
            final long offerId,
            final DecisionChannel channel,
            final boolean requireOwner
    ) {
        final var now = clock.instant();
        final var request = requireOwner
                ? requireOwnedRequest(serviceRequestId, now)
                : requireRequest(serviceRequestId, now);

        final var offer = repository.findByIdAndRequest(offerId, serviceRequestId)
                .orElseThrow(() -> OfferNotFoundException.offer(offerId));

        if (!offer.isSubmitted()) {
            throw new OfferNotSubmittedException(offerId);
        }
        if (!request.open() || !serviceRequestPort.markAccepted(serviceRequestId, now)) {
            throw new ServiceRequestNotOpenException(serviceRequestId);
        }
        if (!repository.accept(offerId, now, channel)) {
            throw new OfferNotSubmittedException(offerId);
        }

        repository.rejectOtherSubmitted(serviceRequestId, offerId, now);
        eventPublisher.publishEvent(new OfferAcceptedEvent(
                offerId,
                serviceRequestId,
                offer.contractor().id(),
                offer.priceMinor(),
                offer.proposedStart(),
                now
        ));
        return reloadOffer(offerId);
    }

    private Offer rejectOffer(
            final long serviceRequestId,
            final long offerId,
            final DecisionChannel channel,
            final boolean requireOwner
    ) {
        final var now = clock.instant();
        if (requireOwner) {
            requireOwnedRequest(serviceRequestId, now);
        } else {
            requireRequest(serviceRequestId, now);
        }

        final var offer = repository.findByIdAndRequest(offerId, serviceRequestId)
                .orElseThrow(() -> OfferNotFoundException.offer(offerId));

        if (!offer.isSubmitted() || !repository.reject(offerId, now, channel)) {
            throw new OfferNotSubmittedException(offerId);
        }

        return reloadOffer(offerId);
    }

    private OfferServiceRequest requireRequest(final long serviceRequestId, final Instant now) {
        return serviceRequestPort.findRequest(serviceRequestId, now)
                .orElseThrow(() -> OfferNotFoundException.serviceRequest(serviceRequestId));
    }

    private OfferServiceRequest requireOwnedRequest(final long serviceRequestId, final Instant now) {
        final var userId = currentUserProvider.require().id();
        final var request = requireRequest(serviceRequestId, now);
        if (!serviceRequestPort.canManageRequest(serviceRequestId, userId)) {
            throw OfferNotFoundException.serviceRequest(serviceRequestId);
        }
        return request;
    }

    private Offer reloadOffer(final long offerId) {
        return repository.findById(offerId)
                .orElseThrow(() -> new IllegalStateException("Stored offer not found: " + offerId));
    }

    private static void validateSubmit(
            final SubmitOfferCommand command,
            final @Nullable String normalizedMessage,
            final Instant now
    ) {
        final var violations = new ArrayList<FieldViolation>();
        if (command.priceMinor() <= 0) {
            violations.add(new FieldViolation("priceMinor", PRICE_NOT_POSITIVE));
        }
        if (command.proposedStart().isBefore(now)) {
            violations.add(new FieldViolation("proposedStart", START_IN_PAST));
        }
        final var duration = command.estimatedDurationMinutes();
        if (duration != null && (duration < 1 || duration > MAX_DURATION_MINUTES)) {
            violations.add(new FieldViolation("estimatedDurationMinutes", DURATION_OUT_OF_RANGE));
        }
        if (normalizedMessage != null && normalizedMessage.length() > MAX_MESSAGE_LENGTH) {
            violations.add(new FieldViolation("message", MESSAGE_TOO_LONG));
        }
        if (!violations.isEmpty()) {
            throw new OfferValidationException(violations);
        }
    }

    private static @Nullable String normalizeMessage(final @Nullable String message) {
        if (message == null || message.isBlank()) {
            return null;
        }
        return message.trim();
    }
}
