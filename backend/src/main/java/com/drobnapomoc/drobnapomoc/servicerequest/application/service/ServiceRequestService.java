package com.drobnapomoc.drobnapomoc.servicerequest.application.service;

import com.drobnapomoc.drobnapomoc.servicerequest.application.ServiceRequestProperties;
import com.drobnapomoc.drobnapomoc.servicerequest.application.command.ClientCommand;
import com.drobnapomoc.drobnapomoc.servicerequest.application.command.CreateServiceRequestCommand;
import com.drobnapomoc.drobnapomoc.servicerequest.application.port.in.CancelMyServiceRequestUseCase;
import com.drobnapomoc.drobnapomoc.servicerequest.application.port.in.CancelServiceRequestUseCase;
import com.drobnapomoc.drobnapomoc.servicerequest.application.port.in.CreateServiceRequestUseCase;
import com.drobnapomoc.drobnapomoc.servicerequest.application.port.in.ExpireServiceRequestsUseCase;
import com.drobnapomoc.drobnapomoc.servicerequest.application.port.in.GetLinkServiceRequestUseCase;
import com.drobnapomoc.drobnapomoc.servicerequest.application.port.in.GetMyServiceRequestUseCase;
import com.drobnapomoc.drobnapomoc.servicerequest.application.port.in.GetOpenServiceRequestUseCase;
import com.drobnapomoc.drobnapomoc.servicerequest.application.port.in.GetServiceRequestUseCase;
import com.drobnapomoc.drobnapomoc.servicerequest.application.port.in.ListAllServiceRequestsUseCase;
import com.drobnapomoc.drobnapomoc.servicerequest.application.port.in.ListMyServiceRequestsUseCase;
import com.drobnapomoc.drobnapomoc.servicerequest.application.port.in.ListOpenServiceRequestsUseCase;
import com.drobnapomoc.drobnapomoc.servicerequest.application.port.in.ServiceRequestForAssignmentUseCase;
import com.drobnapomoc.drobnapomoc.servicerequest.application.port.in.ServiceRequestForOfferUseCase;
import com.drobnapomoc.drobnapomoc.servicerequest.application.port.in.ServiceRequestRecipientsUseCase;
import com.drobnapomoc.drobnapomoc.servicerequest.application.port.out.PriceEstimatorPort;
import com.drobnapomoc.drobnapomoc.servicerequest.application.port.out.ServiceRequestAccessLinkPort;
import com.drobnapomoc.drobnapomoc.servicerequest.application.port.out.ServiceRequestCaregiverPort;
import com.drobnapomoc.drobnapomoc.servicerequest.application.port.out.ServiceRequestConsentPort;
import com.drobnapomoc.drobnapomoc.servicerequest.application.port.out.ServiceRequestContractorPort;
import com.drobnapomoc.drobnapomoc.servicerequest.application.port.out.ServiceRequestDictionaryPort;
import com.drobnapomoc.drobnapomoc.servicerequest.application.port.out.ServiceRequestRepository;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.NewServiceRequest;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.NotifyTarget;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.RequestChannel;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.ServiceRequest;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.ServiceRequestClient;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.ServiceRequestListing;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.ServiceRequestOfferView;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.ServiceRequestRecipients;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.ServiceRequestStatus;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.event.ServiceRequestCreatedEvent;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.event.ServiceRequestsClosedEvent;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.exception.ContractorNotApprovedException;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.exception.ServiceRequestNotCancellableException;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.exception.ServiceRequestNotFoundException;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.exception.ServiceRequestValidationException;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.filter.AdminServiceRequestFilter;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.filter.MyServiceRequestFilter;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.filter.OpenServiceRequestFilter;
import com.drobnapomoc.drobnapomoc.shared.domain.PhoneNumber;
import com.drobnapomoc.drobnapomoc.shared.domain.exception.FieldViolation;
import com.drobnapomoc.drobnapomoc.shared.domain.pagination.Page;
import com.drobnapomoc.drobnapomoc.shared.domain.pagination.PageRequest;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionOperations;

import java.time.Clock;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;

@Service
@RequiredArgsConstructor
class ServiceRequestService implements
        CreateServiceRequestUseCase,
        ListMyServiceRequestsUseCase,
        GetMyServiceRequestUseCase,
        ListOpenServiceRequestsUseCase,
        GetOpenServiceRequestUseCase,
        ListAllServiceRequestsUseCase,
        GetServiceRequestUseCase,
        ServiceRequestForOfferUseCase,
        ServiceRequestForAssignmentUseCase,
        CancelMyServiceRequestUseCase,
        CancelServiceRequestUseCase,
        ExpireServiceRequestsUseCase,
        GetLinkServiceRequestUseCase,
        ServiceRequestRecipientsUseCase {

    static final String EMPTY_FIELD = "Pole nie może być puste.";
    static final String DESCRIPTION_TOO_SHORT = "Opis musi mieć co najmniej 10 znaków.";
    static final String CATEGORY_INVALID = "Wybrana kategoria nie istnieje lub jest nieaktywna.";
    static final String DISTRICT_INVALID = "Wybrana dzielnica nie istnieje.";
    static final String CAREGIVER_NEEDS_SESSION = "Powiadamianie opiekuna wymaga zalogowania.";
    static final String WINDOW_REVERSED = "Koniec terminu nie może być wcześniej niż jego początek.";
    static final String WINDOW_IN_PAST = "Koniec terminu nie może być w przeszłości.";
    static final String CANCEL_REASON_BLANK = "Powód anulowania nie może być pusty.";
    static final String CANCEL_REASON_TOO_LONG = "Powód anulowania nie może przekraczać 1000 znaków.";
    static final String CLIENT_REQUIRED = "Podaj dane klienta albo wskaż podopiecznego.";
    static final String CLIENT_AND_CLIENT_ID_CONFLICT =
            "Podaj albo dane klienta, albo identyfikator podopiecznego, nie oba naraz.";
    static final String CLIENT_ID_INVALID =
            "Wybrany podopieczny nie istnieje lub nie jest aktywnie powiązany z Twoim kontem.";
    static final String CONSENT_REQUIRED = "Wymagana jest zgoda na przetwarzanie danych osobowych (RODO).";

    private static final int DESCRIPTION_MIN_LENGTH = 10;
    private static final int CANCEL_REASON_MAX_LENGTH = 1000;
    private static final Set<ServiceRequestStatus> OPEN_STATUSES = Set.of(ServiceRequestStatus.NEW, ServiceRequestStatus.PRICED);
    private static final Set<ServiceRequestStatus> ASSIGNED_STATUSES =
            Set.of(ServiceRequestStatus.ACCEPTED, ServiceRequestStatus.IN_PROGRESS);

    private final ServiceRequestRepository repository;
    private final ServiceRequestDictionaryPort dictionaryPort;
    private final PriceEstimatorPort priceEstimator;
    private final ServiceRequestContractorPort contractorPort;
    private final ServiceRequestAccessLinkPort accessLinkPort;
    private final ServiceRequestCaregiverPort caregiverPort;
    private final ServiceRequestConsentPort consentPort;
    private final ApplicationEventPublisher eventPublisher;
    private final TransactionOperations transactionOperations;
    private final ServiceRequestProperties properties;
    private final Clock clock;

    @Override
    public ServiceRequest create(final @Nullable Long accountId, final CreateServiceRequestCommand command) {
        final var now = clock.instant();
        final var notifyTarget = Objects.requireNonNullElse(command.notifyTarget(), NotifyTarget.CLIENT);
        final var description = command.description().trim();
        final var clientId = command.clientId();
        final var client = command.client();

        final var violations = new ArrayList<FieldViolation>();
        validateDescription(description, violations);
        validateClientSelection(clientId, client, accountId, violations);
        final var category = dictionaryPort.findActiveCategory(command.categoryId());
        if (category.isEmpty()) {
            violations.add(new FieldViolation("categoryId", CATEGORY_INVALID));
        }
        if (notifyTarget == NotifyTarget.CAREGIVER && accountId == null) {
            violations.add(new FieldViolation("notifyTarget", CAREGIVER_NEEDS_SESSION));
        }
        validateWindow(command.preferredFrom(), command.preferredTo(), now, violations);
        if (!command.dataProcessingConsent()) {
            violations.add(new FieldViolation("dataProcessingConsent", CONSENT_REQUIRED));
        }
        if (!violations.isEmpty()) {
            throw new ServiceRequestValidationException(violations);
        }

        final var estimate = priceEstimator.estimate(category.orElseThrow().name(), description).orElse(null);

        final var storedAt = clock.instant();
        return Objects.requireNonNull(transactionOperations.execute(status -> {
            final var resolvedClientId = clientId != null
                    ? clientId
                    : repository.createClient(toClient(Objects.requireNonNull(client)));
            final var consentId = consentPort.recordDataProcessing(accountId, resolvedClientId, storedAt);
            final var newRequest = new NewServiceRequest(
                    resolvedClientId,
                    consentId,
                    command.categoryId(),
                    description,
                    command.preferredFrom(),
                    command.preferredTo(),
                    notifyTarget,
                    RequestChannel.WEB_FORM,
                    accountId,
                    storedAt.plus(properties.expiry()),
                    estimate,
                    estimate != null ? storedAt : null
            );
            final var created = repository.create(newRequest);
            eventPublisher.publishEvent(
                    new ServiceRequestCreatedEvent(created.id(), created.notifyTarget(), created.createdAt()));
            return created;
        }));
    }

    @Override
    @Transactional(readOnly = true)
    public Page<ServiceRequest> listMine(final long accountId, final MyServiceRequestFilter filter, final PageRequest page) {
        return repository.findAccessible(accountId, filter, page);
    }

    @Override
    @Transactional(readOnly = true)
    public ServiceRequest getMine(final long accountId, final long id) {
        return repository.findByIdAndCreator(id, accountId)
                .orElseThrow(() -> new ServiceRequestNotFoundException(id));
    }

    @Override
    @Transactional(readOnly = true)
    public Page<ServiceRequestListing> listOpen(final long contractorId, final OpenServiceRequestFilter filter, final PageRequest page) {
        requireApprovedContractor(contractorId);
        return repository.findOpen(filter, clock.instant(), page);
    }

    @Override
    @Transactional(readOnly = true)
    public ServiceRequestListing getOpen(final long contractorId, final long id) {
        requireApprovedContractor(contractorId);
        return repository.findOpenById(id, clock.instant())
                .orElseThrow(() -> new ServiceRequestNotFoundException(id));
    }

    @Override
    @Transactional(readOnly = true)
    public Page<ServiceRequest> listAll(final AdminServiceRequestFilter filter, final PageRequest page) {
        return repository.findAll(filter, page);
    }

    @Override
    @Transactional(readOnly = true)
    public ServiceRequest get(final long id) {
        return repository.findById(id)
                .orElseThrow(() -> new ServiceRequestNotFoundException(id));
    }

    @Override
    @Transactional(readOnly = true)
    public Optional<ServiceRequestRecipients> findRecipients(final long serviceRequestId) {
        return repository.findRecipients(serviceRequestId);
    }

    @Override
    @Transactional(readOnly = true)
    public ServiceRequest getForLink(final String token) {
        final var id = accessLinkPort.verifyTracking(token);
        return repository.findById(id).orElseThrow(() -> new ServiceRequestNotFoundException(id));
    }

    @Override
    @Transactional(readOnly = true)
    public Optional<ServiceRequestOfferView> findForOffer(final long serviceRequestId) {
        return repository.findOfferViewById(serviceRequestId);
    }

    @Override
    @Transactional(readOnly = true)
    public boolean canManageRequest(final long serviceRequestId, final long accountId) {
        return repository.canManageRequest(serviceRequestId, accountId);
    }

    @Override
    @Transactional
    public boolean markAccepted(final long serviceRequestId, final Instant now) {
        return repository.markAccepted(serviceRequestId, now);
    }

    @Override
    @Transactional
    public boolean markInProgress(final long serviceRequestId, final Instant now) {
        return repository.changeStatus(
                serviceRequestId, Set.of(ServiceRequestStatus.ACCEPTED), ServiceRequestStatus.IN_PROGRESS, now);
    }

    @Override
    @Transactional
    public boolean markWorkConfirmed(final long serviceRequestId, final Instant now) {
        return repository.changeStatus(serviceRequestId, ASSIGNED_STATUSES, ServiceRequestStatus.WORK_CONFIRMED, now);
    }

    @Override
    @Transactional
    public boolean markUnderReview(final long serviceRequestId, final Instant now) {
        return repository.changeStatus(serviceRequestId, ASSIGNED_STATUSES, ServiceRequestStatus.UNDER_REVIEW, now);
    }

    @Override
    @Transactional
    public boolean markCompleted(final long serviceRequestId, final Instant now) {
        return repository.changeStatus(
                serviceRequestId, Set.of(ServiceRequestStatus.WORK_CONFIRMED), ServiceRequestStatus.COMPLETED, now);
    }

    @Override
    @Transactional
    public boolean markDisputed(final long serviceRequestId, final Instant now) {
        return repository.changeStatus(
                serviceRequestId, Set.of(ServiceRequestStatus.WORK_CONFIRMED), ServiceRequestStatus.DISPUTED, now);
    }

    @Override
    @Transactional
    public boolean resolveDispute(final long serviceRequestId, final boolean upheld, final Instant now) {
        final var target = upheld ? ServiceRequestStatus.RESOLVED : ServiceRequestStatus.COMPLETED;
        return repository.changeStatus(serviceRequestId, Set.of(ServiceRequestStatus.DISPUTED), target, now);
    }

    @Override
    @Transactional
    public boolean reopen(final long serviceRequestId, final Instant now) {
        return repository.reopen(serviceRequestId, now, now.plus(properties.expiry()));
    }

    @Override
    @Transactional
    public ServiceRequest cancelMine(final long accountId, final long serviceRequestId, final String reason) {
        final var normalizedReason = validateCancelReason(reason);
        final var request = repository.findByIdAndCreator(serviceRequestId, accountId)
                .orElseThrow(() -> new ServiceRequestNotFoundException(serviceRequestId));
        return cancelRequest(request, normalizedReason);
    }

    @Override
    @Transactional
    public ServiceRequest cancel(final long serviceRequestId, final String reason) {
        final var normalizedReason = validateCancelReason(reason);
        final var request = repository.findById(serviceRequestId)
                .orElseThrow(() -> new ServiceRequestNotFoundException(serviceRequestId));
        return cancelRequest(request, normalizedReason);
    }

    @Override
    @Transactional
    public int expireOverdue() {
        final var now = clock.instant();
        final var expiredIds = repository.expireOverdue(now);
        if (!expiredIds.isEmpty()) {
            accessLinkPort.revokeForRequests(expiredIds, now);
            eventPublisher.publishEvent(new ServiceRequestsClosedEvent(expiredIds, now));
        }
        return expiredIds.size();
    }

    private ServiceRequest cancelRequest(final ServiceRequest request, final String reason) {
        final var now = clock.instant();
        if (!OPEN_STATUSES.contains(request.status()) || !repository.cancel(request.id(), reason, now)) {
            throw new ServiceRequestNotCancellableException(request.id());
        }
        accessLinkPort.revokeForRequests(List.of(request.id()), now);
        eventPublisher.publishEvent(new ServiceRequestsClosedEvent(List.of(request.id()), now));
        return repository.findById(request.id())
                .orElseThrow(() -> new IllegalStateException("Stored service request not found: " + request.id()));
    }

    private static String validateCancelReason(final String reason) {
        final var normalized = reason.trim();
        if (normalized.isEmpty()) {
            throw new ServiceRequestValidationException(List.of(new FieldViolation("reason", CANCEL_REASON_BLANK)));
        }
        if (normalized.length() > CANCEL_REASON_MAX_LENGTH) {
            throw new ServiceRequestValidationException(List.of(new FieldViolation("reason", CANCEL_REASON_TOO_LONG)));
        }
        return normalized;
    }

    private void requireApprovedContractor(final long contractorId) {
        if (!contractorPort.isApproved(contractorId)) {
            throw new ContractorNotApprovedException(contractorId);
        }
    }

    private static void validateDescription(final String description, final List<FieldViolation> violations) {
        if (description.isEmpty()) {
            violations.add(new FieldViolation("description", EMPTY_FIELD));
        } else if (description.length() < DESCRIPTION_MIN_LENGTH) {
            violations.add(new FieldViolation("description", DESCRIPTION_TOO_SHORT));
        }
    }

    private void validateClientSelection(
            final @Nullable Long clientId,
            final @Nullable ClientCommand client,
            final @Nullable Long accountId,
            final List<FieldViolation> violations
    ) {
        if (clientId == null && client == null) {
            violations.add(new FieldViolation("client", CLIENT_REQUIRED));
            return;
        }
        if (clientId != null && client != null) {
            violations.add(new FieldViolation("clientId", CLIENT_AND_CLIENT_ID_CONFLICT));
            return;
        }
        if (clientId != null) {
            if (accountId == null || !caregiverPort.canUseClientForRequest(accountId, clientId)) {
                violations.add(new FieldViolation("clientId", CLIENT_ID_INVALID));
            }
            return;
        }
        final var nonNullClient = Objects.requireNonNull(client);
        validateClientText(nonNullClient, violations);
        if (!dictionaryPort.districtExists(nonNullClient.districtId())) {
            violations.add(new FieldViolation("client.districtId", DISTRICT_INVALID));
        }
    }

    private static void validateClientText(final ClientCommand client, final List<FieldViolation> violations) {
        requireText("client.firstName", client.firstName(), violations);
        requireText("client.lastName", client.lastName(), violations);
        requireText("client.street", client.street(), violations);
        requireText("client.houseNumber", client.houseNumber(), violations);
    }

    private static void requireText(final String field, final String value, final List<FieldViolation> violations) {
        if (value.isBlank()) {
            violations.add(new FieldViolation(field, EMPTY_FIELD));
        }
    }

    private static void validateWindow(
            final @Nullable Instant from,
            final @Nullable Instant to,
            final Instant now,
            final List<FieldViolation> violations
    ) {
        if (to == null) {
            return;
        }
        if (from != null && to.isBefore(from)) {
            violations.add(new FieldViolation("preferredTo", WINDOW_REVERSED));
        } else if (to.isBefore(now)) {
            violations.add(new FieldViolation("preferredTo", WINDOW_IN_PAST));
        }
    }

    private static ServiceRequestClient toClient(final ClientCommand client) {
        final var apartment = client.apartmentNumber() == null || client.apartmentNumber().isBlank()
                ? null
                : client.apartmentNumber().trim();
        return new ServiceRequestClient(
                client.firstName().trim(),
                client.lastName().trim(),
                PhoneNumber.normalize(client.phone()),
                client.street().trim(),
                client.houseNumber().trim(),
                apartment,
                client.postalCode().trim(),
                client.districtId()
        );
    }
}
