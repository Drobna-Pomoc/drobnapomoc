package com.drobnapomoc.drobnapomoc.assignment.application.service;

import com.drobnapomoc.drobnapomoc.assignment.application.command.CreateAssignmentCommand;
import com.drobnapomoc.drobnapomoc.assignment.application.port.in.AdminCancelAssignmentUseCase;
import com.drobnapomoc.drobnapomoc.assignment.application.port.in.AdminConfirmQualityUseCase;
import com.drobnapomoc.drobnapomoc.assignment.application.port.in.AdminConfirmWorkUseCase;
import com.drobnapomoc.drobnapomoc.assignment.application.port.in.CancelMyAssignmentUseCase;
import com.drobnapomoc.drobnapomoc.assignment.application.port.in.CancelMyServiceRequestAssignmentUseCase;
import com.drobnapomoc.drobnapomoc.assignment.application.port.in.ConfirmQualityOnMyServiceRequestUseCase;
import com.drobnapomoc.drobnapomoc.assignment.application.port.in.ConfirmQualityThroughLinkUseCase;
import com.drobnapomoc.drobnapomoc.assignment.application.port.in.ConfirmWorkOnMyServiceRequestUseCase;
import com.drobnapomoc.drobnapomoc.assignment.application.port.in.ConfirmWorkThroughLinkUseCase;
import com.drobnapomoc.drobnapomoc.assignment.application.port.in.CreateAssignmentUseCase;
import com.drobnapomoc.drobnapomoc.assignment.application.port.in.FinishMyAssignmentUseCase;
import com.drobnapomoc.drobnapomoc.assignment.application.port.in.GetAssignmentUseCase;
import com.drobnapomoc.drobnapomoc.assignment.application.port.in.GetLinkAssignmentUseCase;
import com.drobnapomoc.drobnapomoc.assignment.application.port.in.GetMyAssignmentUseCase;
import com.drobnapomoc.drobnapomoc.assignment.application.port.in.GetMyServiceRequestAssignmentUseCase;
import com.drobnapomoc.drobnapomoc.assignment.application.port.in.ListAllAssignmentsUseCase;
import com.drobnapomoc.drobnapomoc.assignment.application.port.in.ListMyAssignmentsUseCase;
import com.drobnapomoc.drobnapomoc.assignment.application.port.in.ResolveDisputedAssignmentUseCase;
import com.drobnapomoc.drobnapomoc.assignment.application.port.in.StartMyAssignmentUseCase;
import com.drobnapomoc.drobnapomoc.assignment.application.port.out.AssignmentAccessLinkPort;
import com.drobnapomoc.drobnapomoc.assignment.application.port.out.AssignmentLinkGrant;
import com.drobnapomoc.drobnapomoc.assignment.application.port.out.AssignmentOfferPort;
import com.drobnapomoc.drobnapomoc.assignment.application.port.out.AssignmentRepository;
import com.drobnapomoc.drobnapomoc.assignment.application.port.out.AssignmentServiceRequestPort;
import com.drobnapomoc.drobnapomoc.assignment.application.port.out.VisitCodeGenerator;
import com.drobnapomoc.drobnapomoc.assignment.domain.Assignment;
import com.drobnapomoc.drobnapomoc.assignment.domain.AssignmentStatus;
import com.drobnapomoc.drobnapomoc.assignment.domain.NewAssignment;
import com.drobnapomoc.drobnapomoc.assignment.domain.event.AssignmentCreatedEvent;
import com.drobnapomoc.drobnapomoc.assignment.domain.event.QualityRejectedEvent;
import com.drobnapomoc.drobnapomoc.assignment.domain.event.WorkConfirmedEvent;
import com.drobnapomoc.drobnapomoc.assignment.domain.event.WorkFinishedEvent;
import com.drobnapomoc.drobnapomoc.assignment.domain.exception.AssignmentNotFoundException;
import com.drobnapomoc.drobnapomoc.assignment.domain.exception.AssignmentStateConflictException;
import com.drobnapomoc.drobnapomoc.assignment.domain.exception.AssignmentValidationException;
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
import java.util.List;
import java.util.Objects;
import java.util.Set;

@Service
@RequiredArgsConstructor
class AssignmentService implements
        CreateAssignmentUseCase,
        GetMyServiceRequestAssignmentUseCase,
        ConfirmWorkOnMyServiceRequestUseCase,
        ConfirmQualityOnMyServiceRequestUseCase,
        CancelMyServiceRequestAssignmentUseCase,
        ListMyAssignmentsUseCase,
        GetMyAssignmentUseCase,
        StartMyAssignmentUseCase,
        FinishMyAssignmentUseCase,
        CancelMyAssignmentUseCase,
        ListAllAssignmentsUseCase,
        GetAssignmentUseCase,
        AdminConfirmWorkUseCase,
        AdminConfirmQualityUseCase,
        AdminCancelAssignmentUseCase,
        GetLinkAssignmentUseCase,
        ConfirmWorkThroughLinkUseCase,
        ConfirmQualityThroughLinkUseCase,
        ResolveDisputedAssignmentUseCase {

    static final String REASON_BLANK = "Powód anulowania nie może być pusty.";
    static final String REASON_TOO_LONG = "Powód anulowania nie może przekraczać 1000 znaków.";
    static final String COMPLAINT_DESCRIPTION_BLANK = "Podaj opis reklamacji.";
    static final String COMPLAINT_DESCRIPTION_TOO_LONG = "Opis reklamacji nie może przekraczać 2000 znaków.";

    private static final int MAX_REASON_LENGTH = 1000;
    private static final int MAX_COMPLAINT_DESCRIPTION_LENGTH = 2000;

    private final AssignmentRepository repository;
    private final AssignmentServiceRequestPort serviceRequestPort;
    private final AssignmentOfferPort offerPort;
    private final AssignmentAccessLinkPort accessLinkPort;
    private final VisitCodeGenerator visitCodeGenerator;
    private final ApplicationEventPublisher eventPublisher;
    private final Clock clock;

    @Override
    @Transactional
    public Assignment create(final CreateAssignmentCommand command) {
        final var visitCode = visitCodeGenerator.generate();
        final var created = repository.create(new NewAssignment(
                command.serviceRequestId(),
                command.offerId(),
                command.contractorId(),
                command.scheduledStart(),
                command.priceMinor(),
                visitCode,
                command.createdAt()
        ));
        eventPublisher.publishEvent(new AssignmentCreatedEvent(
                created.id(),
                created.serviceRequestId(),
                visitCode,
                created.scheduledStart(),
                created.contractor().firstName()
        ));
        return created;
    }

    @Override
    @Transactional(readOnly = true)
    public Assignment getForMyServiceRequest(final long accountId, final long serviceRequestId) {
        return requireCreatorAssignment(accountId, serviceRequestId);
    }

    @Override
    @Transactional
    public Assignment confirmWorkOnMyServiceRequest(final long accountId, final long serviceRequestId, final boolean workDone) {
        return confirmWork(requireCreatorAssignment(accountId, serviceRequestId), workDone, DecisionChannel.APP);
    }

    @Override
    @Transactional
    public Assignment confirmQualityOnMyServiceRequest(
            final long accountId,
            final long serviceRequestId,
            final boolean qualityOk,
            final @Nullable String complaintDescription
    ) {
        final var normalizedDescription = qualityOk ? null : validateComplaintDescription(complaintDescription);
        return confirmQuality(requireCreatorAssignment(accountId, serviceRequestId), qualityOk, normalizedDescription,
                DecisionChannel.APP, accountId);
    }

    @Override
    @Transactional
    public Assignment cancelForMyServiceRequest(final long accountId, final long serviceRequestId, final String reason) {
        final var normalizedReason = validateReason(reason);
        final var assignment = requireCreatorAssignment(accountId, serviceRequestId);
        return cancel(accountId, assignment, assignment.canBeCancelledByParticipant(), Assignment.PARTICIPANT_CANCELLABLE,
                normalizedReason);
    }

    @Override
    @Transactional(readOnly = true)
    public Page<Assignment> listMine(final long accountId, final PageRequest page) {
        return repository.findByContractor(accountId, page).map(Assignment::forContractor);
    }

    @Override
    @Transactional(readOnly = true)
    public Assignment getMine(final long accountId, final long assignmentId) {
        return requireContractorAssignment(accountId, assignmentId).forContractor();
    }

    @Override
    @Transactional
    public Assignment start(final long accountId, final long assignmentId) {
        final var assignment = requireContractorAssignment(accountId, assignmentId);
        if (!assignment.canStart()) {
            throw conflict(AssignmentStateConflictException.START_NOT_ALLOWED);
        }
        final var now = clock.instant();
        requireApplied(repository.markStarted(assignment.id(), now), AssignmentStateConflictException.START_NOT_ALLOWED);
        requireApplied(serviceRequestPort.markInProgress(assignment.serviceRequestId(), now),
                AssignmentStateConflictException.START_NOT_ALLOWED);
        return reload(assignment.id()).forContractor();
    }

    @Override
    @Transactional
    public Assignment finish(final long accountId, final long assignmentId) {
        final var message = AssignmentStateConflictException.FINISH_NOT_ALLOWED;
        final var assignment = requireContractorAssignment(accountId, assignmentId);
        if (!assignment.canFinish()) {
            throw conflict(message);
        }
        final var now = clock.instant();
        requireApplied(repository.markFinished(assignment.id(), now), message);
        eventPublisher.publishEvent(new WorkFinishedEvent(assignment.id(), assignment.serviceRequestId(), now));
        return reload(assignment.id()).forContractor();
    }

    @Override
    @Transactional
    public Assignment cancelMine(final long accountId, final long assignmentId, final String reason) {
        final var normalizedReason = validateReason(reason);
        final var assignment = requireContractorAssignment(accountId, assignmentId);
        return cancel(accountId, assignment, assignment.canBeCancelledByParticipant(), Assignment.PARTICIPANT_CANCELLABLE,
                normalizedReason).forContractor();
    }

    @Override
    @Transactional(readOnly = true)
    public Page<Assignment> listAll(final @Nullable AssignmentStatus status, final PageRequest page) {
        return repository.findAll(status, page);
    }

    @Override
    @Transactional(readOnly = true)
    public Assignment get(final long assignmentId) {
        return requireAssignment(assignmentId);
    }

    @Override
    @Transactional
    public Assignment adminConfirmWork(final long assignmentId, final boolean workDone) {
        return confirmWork(requireAssignment(assignmentId), workDone, DecisionChannel.CONSULTANT);
    }

    @Override
    @Transactional
    public Assignment adminConfirmQuality(
            final long accountId,
            final long assignmentId,
            final boolean qualityOk,
            final @Nullable String complaintDescription
    ) {
        final var normalizedDescription = qualityOk ? null : validateComplaintDescription(complaintDescription);
        return confirmQuality(requireAssignment(assignmentId), qualityOk, normalizedDescription,
                DecisionChannel.CONSULTANT, accountId);
    }

    @Override
    @Transactional
    public Assignment adminCancel(final long accountId, final long assignmentId, final String reason) {
        final var normalizedReason = validateReason(reason);
        final var assignment = requireAssignment(assignmentId);
        return cancel(accountId, assignment, assignment.canBeCancelledByConsultant(), Assignment.CONSULTANT_CANCELLABLE,
                normalizedReason);
    }

    @Override
    @Transactional(readOnly = true)
    public Assignment getForLink(final String token) {
        final var grant = accessLinkPort.verifyView(token);
        final var assignmentId = grant.assignmentId();
        if (assignmentId != null) {
            return requireAssignment(assignmentId);
        }
        return repository.findActiveByRequest(grant.serviceRequestId())
                .orElseThrow(() -> AssignmentNotFoundException.serviceRequest(grant.serviceRequestId()));
    }

    @Override
    @Transactional
    public Assignment confirmWorkThroughLink(final String token, final boolean workDone) {
        final var grant = accessLinkPort.verifyWork(token);
        final var confirmed = confirmWork(requireLinkedAssignment(grant), workDone, DecisionChannel.LINK);
        accessLinkPort.markUsed(grant.tokenId());
        return confirmed;
    }

    @Override
    @Transactional
    public Assignment confirmQualityThroughLink(
            final String token,
            final boolean qualityOk,
            final @Nullable String complaintDescription
    ) {
        final var normalizedDescription = qualityOk ? null : validateComplaintDescription(complaintDescription);
        final var grant = accessLinkPort.verifyQuality(token);
        final var confirmed = confirmQuality(
                requireLinkedAssignment(grant), qualityOk, normalizedDescription, DecisionChannel.LINK, null);
        accessLinkPort.markUsed(grant.tokenId());
        return confirmed;
    }

    @Override
    @Transactional
    public void resolveDispute(
            final long assignmentId,
            final long serviceRequestId,
            final boolean upheld,
            final Instant now
    ) {
        final var target = upheld ? AssignmentStatus.RESOLVED : AssignmentStatus.COMPLETED;
        final var assignmentUpdated = repository.resolveDispute(assignmentId, target);
        final var requestUpdated = serviceRequestPort.resolveDispute(serviceRequestId, upheld, now);
        if (!assignmentUpdated || !requestUpdated) {
            throw new IllegalStateException(
                    "Disputed assignment " + assignmentId + " or service request " + serviceRequestId
                            + " could not be resolved to " + target);
        }
    }

    private Assignment requireLinkedAssignment(final AssignmentLinkGrant grant) {
        final var assignmentId = Objects.requireNonNull(grant.assignmentId(), "Confirmation link without assignment");
        return requireAssignment(assignmentId);
    }

    private Assignment confirmWork(final Assignment assignment, final boolean workDone, final DecisionChannel via) {
        final var message = AssignmentStateConflictException.WORK_CONFIRMATION_NOT_ALLOWED;
        if (!assignment.canConfirmWork()) {
            throw conflict(message);
        }
        final var now = clock.instant();
        requireApplied(repository.confirmWork(assignment.id(), workDone, now, via), message);
        final var requestMoved = workDone
                ? serviceRequestPort.markWorkConfirmed(assignment.serviceRequestId(), now)
                : serviceRequestPort.markUnderReview(assignment.serviceRequestId(), now);
        requireApplied(requestMoved, message);
        eventPublisher.publishEvent(
                new WorkConfirmedEvent(assignment.id(), assignment.serviceRequestId(), workDone, now));
        return reload(assignment.id());
    }

    private Assignment confirmQuality(
            final Assignment assignment,
            final boolean qualityOk,
            final @Nullable String complaintDescription,
            final DecisionChannel via,
            final @Nullable Long openedBy
    ) {
        final var message = AssignmentStateConflictException.QUALITY_CONFIRMATION_NOT_ALLOWED;
        if (!assignment.canConfirmQuality()) {
            throw conflict(message);
        }
        final var now = clock.instant();
        requireApplied(repository.confirmQuality(assignment.id(), qualityOk, now, via), message);
        final var requestMoved = qualityOk
                ? serviceRequestPort.markCompleted(assignment.serviceRequestId(), now)
                : serviceRequestPort.markDisputed(assignment.serviceRequestId(), now);
        requireApplied(requestMoved, message);
        if (!qualityOk) {
            eventPublisher.publishEvent(new QualityRejectedEvent(
                    assignment.id(),
                    assignment.serviceRequestId(),
                    openedBy,
                    Objects.requireNonNull(complaintDescription),
                    now
            ));
        }
        return reload(assignment.id());
    }

    private Assignment cancel(
            final long accountId,
            final Assignment assignment,
            final boolean allowed,
            final Set<AssignmentStatus> allowedFrom,
            final String reason
    ) {
        final var message = AssignmentStateConflictException.CANCEL_NOT_ALLOWED;
        if (!allowed) {
            throw conflict(message);
        }
        final var now = clock.instant();
        requireApplied(repository.cancel(assignment.id(), allowedFrom, accountId, reason, now), message);
        requireApplied(offerPort.cancelAccepted(assignment.offerId(), now), message);
        requireApplied(serviceRequestPort.reopen(assignment.serviceRequestId(), now), message);
        return reload(assignment.id());
    }

    private Assignment requireCreatorAssignment(final long accountId, final long serviceRequestId) {
        return repository.findActiveByRequestAndCreator(serviceRequestId, accountId)
                .orElseThrow(() -> AssignmentNotFoundException.serviceRequest(serviceRequestId));
    }

    private Assignment requireContractorAssignment(final long accountId, final long assignmentId) {
        return repository.findByIdAndContractor(assignmentId, accountId)
                .orElseThrow(() -> AssignmentNotFoundException.assignment(assignmentId));
    }

    private Assignment requireAssignment(final long assignmentId) {
        return repository.findById(assignmentId)
                .orElseThrow(() -> AssignmentNotFoundException.assignment(assignmentId));
    }

    private Assignment reload(final long assignmentId) {
        return repository.findById(assignmentId)
                .orElseThrow(() -> new IllegalStateException("Stored assignment not found: " + assignmentId));
    }

    private static void requireApplied(final boolean applied, final String message) {
        if (!applied) {
            throw conflict(message);
        }
    }

    private static AssignmentStateConflictException conflict(final String message) {
        return new AssignmentStateConflictException(message);
    }

    private static String validateReason(final String reason) {
        final var normalized = reason.trim();
        if (normalized.isEmpty()) {
            throw invalidReason(REASON_BLANK);
        }
        if (normalized.length() > MAX_REASON_LENGTH) {
            throw invalidReason(REASON_TOO_LONG);
        }
        return normalized;
    }

    private static AssignmentValidationException invalidReason(final String message) {
        return new AssignmentValidationException(List.of(new FieldViolation("reason", message)));
    }

    private static String validateComplaintDescription(final @Nullable String description) {
        if (description == null) {
            throw invalidComplaintDescription(COMPLAINT_DESCRIPTION_BLANK);
        }
        final var normalized = description.trim();
        if (normalized.isEmpty()) {
            throw invalidComplaintDescription(COMPLAINT_DESCRIPTION_BLANK);
        }
        if (normalized.length() > MAX_COMPLAINT_DESCRIPTION_LENGTH) {
            throw invalidComplaintDescription(COMPLAINT_DESCRIPTION_TOO_LONG);
        }
        return normalized;
    }

    private static AssignmentValidationException invalidComplaintDescription(final String message) {
        return new AssignmentValidationException(
                List.of(new FieldViolation("complaintDescription", message)));
    }
}
