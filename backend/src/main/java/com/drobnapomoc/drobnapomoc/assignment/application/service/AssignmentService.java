package com.drobnapomoc.drobnapomoc.assignment.application.service;

import com.drobnapomoc.drobnapomoc.assignment.application.command.CreateAssignmentCommand;
import com.drobnapomoc.drobnapomoc.assignment.application.port.in.AdminCancelAssignmentUseCase;
import com.drobnapomoc.drobnapomoc.assignment.application.port.in.AdminConfirmQualityUseCase;
import com.drobnapomoc.drobnapomoc.assignment.application.port.in.AdminConfirmWorkUseCase;
import com.drobnapomoc.drobnapomoc.assignment.application.port.in.CancelMyAssignmentUseCase;
import com.drobnapomoc.drobnapomoc.assignment.application.port.in.CancelMyServiceRequestAssignmentUseCase;
import com.drobnapomoc.drobnapomoc.assignment.application.port.in.ConfirmQualityOnMyServiceRequestUseCase;
import com.drobnapomoc.drobnapomoc.assignment.application.port.in.ConfirmWorkOnMyServiceRequestUseCase;
import com.drobnapomoc.drobnapomoc.assignment.application.port.in.CreateAssignmentUseCase;
import com.drobnapomoc.drobnapomoc.assignment.application.port.in.GetAssignmentUseCase;
import com.drobnapomoc.drobnapomoc.assignment.application.port.in.GetMyAssignmentUseCase;
import com.drobnapomoc.drobnapomoc.assignment.application.port.in.GetMyServiceRequestAssignmentUseCase;
import com.drobnapomoc.drobnapomoc.assignment.application.port.in.ListAllAssignmentsUseCase;
import com.drobnapomoc.drobnapomoc.assignment.application.port.in.ListMyAssignmentsUseCase;
import com.drobnapomoc.drobnapomoc.assignment.application.port.in.StartMyAssignmentUseCase;
import com.drobnapomoc.drobnapomoc.assignment.application.port.out.AssignmentOfferPort;
import com.drobnapomoc.drobnapomoc.assignment.application.port.out.AssignmentRepository;
import com.drobnapomoc.drobnapomoc.assignment.application.port.out.AssignmentServiceRequestPort;
import com.drobnapomoc.drobnapomoc.assignment.application.port.out.VisitCodeGenerator;
import com.drobnapomoc.drobnapomoc.assignment.domain.Assignment;
import com.drobnapomoc.drobnapomoc.assignment.domain.AssignmentStatus;
import com.drobnapomoc.drobnapomoc.assignment.domain.DecisionChannel;
import com.drobnapomoc.drobnapomoc.assignment.domain.NewAssignment;
import com.drobnapomoc.drobnapomoc.assignment.domain.exception.AssignmentFieldViolation;
import com.drobnapomoc.drobnapomoc.assignment.domain.exception.AssignmentNotFoundException;
import com.drobnapomoc.drobnapomoc.assignment.domain.exception.AssignmentStateConflictException;
import com.drobnapomoc.drobnapomoc.assignment.domain.exception.AssignmentValidationException;
import com.drobnapomoc.drobnapomoc.shared.domain.CurrentUserProvider;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.util.List;
import java.util.Set;

/**
 * Every action: load the assignment visible to the caller (404), check its state (409), apply a conditional update
 * (409 when a concurrent action won), move the service request (and the offer when cancelling), reload. A conflict
 * thrown after an update rolls the whole transaction back.
 */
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
        CancelMyAssignmentUseCase,
        ListAllAssignmentsUseCase,
        GetAssignmentUseCase,
        AdminConfirmWorkUseCase,
        AdminConfirmQualityUseCase,
        AdminCancelAssignmentUseCase {

    static final String REASON_BLANK = "Powód anulowania nie może być pusty.";
    static final String REASON_TOO_LONG = "Powód anulowania nie może przekraczać 1000 znaków.";

    private static final int MAX_REASON_LENGTH = 1000;

    private final AssignmentRepository repository;
    private final AssignmentServiceRequestPort serviceRequestPort;
    private final AssignmentOfferPort offerPort;
    private final VisitCodeGenerator visitCodeGenerator;
    private final CurrentUserProvider currentUserProvider;
    private final Clock clock;

    @Override
    @Transactional
    public Assignment create(final CreateAssignmentCommand command) {
        return repository.create(new NewAssignment(
                command.serviceRequestId(),
                command.offerId(),
                command.contractorId(),
                command.scheduledStart(),
                command.priceMinor(),
                visitCodeGenerator.generate(),
                command.createdAt()
        ));
    }

    @Override
    @Transactional(readOnly = true)
    public Assignment getForMyServiceRequest(final long serviceRequestId) {
        return requireCreatorAssignment(serviceRequestId);
    }

    @Override
    @Transactional
    public Assignment confirmWorkOnMyServiceRequest(final long serviceRequestId, final boolean workDone) {
        return confirmWork(requireCreatorAssignment(serviceRequestId), workDone, DecisionChannel.APP);
    }

    @Override
    @Transactional
    public Assignment confirmQualityOnMyServiceRequest(final long serviceRequestId, final boolean qualityOk) {
        return confirmQuality(requireCreatorAssignment(serviceRequestId), qualityOk, DecisionChannel.APP);
    }

    @Override
    @Transactional
    public Assignment cancelForMyServiceRequest(final long serviceRequestId, final String reason) {
        final var normalizedReason = validateReason(reason);
        final var assignment = requireCreatorAssignment(serviceRequestId);
        return cancel(assignment, assignment.canBeCancelledByParticipant(), Assignment.PARTICIPANT_CANCELLABLE,
                normalizedReason);
    }

    @Override
    @Transactional(readOnly = true)
    public List<Assignment> listMine() {
        return repository.findByContractor(currentUserProvider.require().id()).stream()
                .map(Assignment::forContractor)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public Assignment getMine(final long assignmentId) {
        return requireContractorAssignment(assignmentId).forContractor();
    }

    @Override
    @Transactional
    public Assignment start(final long assignmentId) {
        final var assignment = requireContractorAssignment(assignmentId);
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
    public Assignment cancelMine(final long assignmentId, final String reason) {
        final var normalizedReason = validateReason(reason);
        final var assignment = requireContractorAssignment(assignmentId);
        return cancel(assignment, assignment.canBeCancelledByParticipant(), Assignment.PARTICIPANT_CANCELLABLE,
                normalizedReason).forContractor();
    }

    @Override
    @Transactional(readOnly = true)
    public List<Assignment> listAll(final @Nullable AssignmentStatus status) {
        return repository.findAll(status);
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
    public Assignment adminConfirmQuality(final long assignmentId, final boolean qualityOk) {
        return confirmQuality(requireAssignment(assignmentId), qualityOk, DecisionChannel.CONSULTANT);
    }

    @Override
    @Transactional
    public Assignment adminCancel(final long assignmentId, final String reason) {
        final var normalizedReason = validateReason(reason);
        final var assignment = requireAssignment(assignmentId);
        return cancel(assignment, assignment.canBeCancelledByConsultant(), Assignment.CONSULTANT_CANCELLABLE,
                normalizedReason);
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
        return reload(assignment.id());
    }

    private Assignment confirmQuality(final Assignment assignment, final boolean qualityOk, final DecisionChannel via) {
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
        return reload(assignment.id());
    }

    private Assignment cancel(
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
        final var cancelledBy = currentUserProvider.require().id();
        requireApplied(repository.cancel(assignment.id(), allowedFrom, cancelledBy, reason, now), message);
        requireApplied(offerPort.cancelAccepted(assignment.offerId(), now), message);
        requireApplied(serviceRequestPort.reopen(assignment.serviceRequestId(), now), message);
        return reload(assignment.id());
    }

    private Assignment requireCreatorAssignment(final long serviceRequestId) {
        return repository.findActiveByRequestAndCreator(serviceRequestId, currentUserProvider.require().id())
                .orElseThrow(() -> AssignmentNotFoundException.serviceRequest(serviceRequestId));
    }

    private Assignment requireContractorAssignment(final long assignmentId) {
        return repository.findByIdAndContractor(assignmentId, currentUserProvider.require().id())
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
        return new AssignmentValidationException(List.of(new AssignmentFieldViolation("reason", message)));
    }
}
