package com.drobnapomoc.drobnapomoc.complaint.application.service;

import com.drobnapomoc.drobnapomoc.complaint.application.command.CloseComplaintCommand;
import com.drobnapomoc.drobnapomoc.complaint.application.command.OpenComplaintCommand;
import com.drobnapomoc.drobnapomoc.complaint.application.port.in.CloseComplaintUseCase;
import com.drobnapomoc.drobnapomoc.complaint.application.port.in.GetComplaintUseCase;
import com.drobnapomoc.drobnapomoc.complaint.application.port.in.GetMyAssignmentComplaintUseCase;
import com.drobnapomoc.drobnapomoc.complaint.application.port.in.GetMyServiceRequestComplaintUseCase;
import com.drobnapomoc.drobnapomoc.complaint.application.port.in.ListAllComplaintsUseCase;
import com.drobnapomoc.drobnapomoc.complaint.application.port.in.OpenComplaintUseCase;
import com.drobnapomoc.drobnapomoc.complaint.application.port.in.StartComplaintReviewUseCase;
import com.drobnapomoc.drobnapomoc.complaint.application.port.out.ComplaintAssignmentPort;
import com.drobnapomoc.drobnapomoc.complaint.application.port.out.ComplaintRepository;
import com.drobnapomoc.drobnapomoc.complaint.domain.Complaint;
import com.drobnapomoc.drobnapomoc.complaint.domain.ComplaintDecision;
import com.drobnapomoc.drobnapomoc.complaint.domain.ComplaintStatus;
import com.drobnapomoc.drobnapomoc.complaint.domain.NewComplaint;
import com.drobnapomoc.drobnapomoc.complaint.domain.event.ComplaintClosedEvent;
import com.drobnapomoc.drobnapomoc.complaint.domain.event.ComplaintReviewStartedEvent;
import com.drobnapomoc.drobnapomoc.complaint.domain.exception.ComplaintNotFoundException;
import com.drobnapomoc.drobnapomoc.complaint.domain.exception.ComplaintStateConflictException;
import com.drobnapomoc.drobnapomoc.complaint.domain.exception.ComplaintValidationException;
import com.drobnapomoc.drobnapomoc.shared.domain.exception.FieldViolation;
import com.drobnapomoc.drobnapomoc.shared.domain.pagination.Page;
import com.drobnapomoc.drobnapomoc.shared.domain.pagination.PageRequest;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.util.List;

@Service
@RequiredArgsConstructor
class ComplaintService implements
        OpenComplaintUseCase,
        GetMyServiceRequestComplaintUseCase,
        GetMyAssignmentComplaintUseCase,
        ListAllComplaintsUseCase,
        GetComplaintUseCase,
        StartComplaintReviewUseCase,
        CloseComplaintUseCase {

    static final String DECISION_NOTE_BLANK = "Uzasadnienie decyzji nie może być puste.";
    static final String DECISION_NOTE_TOO_LONG = "Uzasadnienie decyzji nie może przekraczać 2000 znaków.";

    private static final int MAX_DECISION_NOTE_LENGTH = 2000;

    private final ComplaintRepository repository;
    private final ComplaintAssignmentPort assignmentPort;
    private final ApplicationEventPublisher eventPublisher;
    private final Clock clock;

    @Override
    @Transactional
    public Complaint open(final OpenComplaintCommand command) {
        return repository.create(new NewComplaint(
                command.assignmentId(),
                command.description(),
                command.openedBy(),
                command.openedAt()
        ));
    }

    @Override
    @Transactional(readOnly = true)
    public Complaint getForMyServiceRequest(final long accountId, final long serviceRequestId) {
        return repository.findActiveByRequestAndCreator(serviceRequestId, accountId)
                .orElseThrow(() -> ComplaintNotFoundException.serviceRequest(serviceRequestId));
    }

    @Override
    @Transactional(readOnly = true)
    public Complaint getForMyAssignment(final long accountId, final long assignmentId) {
        return repository.findByAssignmentAndContractor(assignmentId, accountId)
                .orElseThrow(() -> ComplaintNotFoundException.assignment(assignmentId));
    }

    @Override
    @Transactional(readOnly = true)
    public Page<Complaint> listAll(final @Nullable ComplaintStatus status, final PageRequest page) {
        return repository.findAll(status, page);
    }

    @Override
    @Transactional(readOnly = true)
    public Complaint get(final long complaintId) {
        return requireComplaint(complaintId);
    }

    @Override
    @Transactional
    public Complaint startReview(final long accountId, final long complaintId) {
        final var complaint = requireComplaint(complaintId);
        if (!complaint.canStartReview()) {
            throw conflict(ComplaintStateConflictException.START_REVIEW_NOT_ALLOWED);
        }
        requireApplied(
                repository.startReview(complaint.id(), accountId),
                ComplaintStateConflictException.START_REVIEW_NOT_ALLOWED
        );
        eventPublisher.publishEvent(new ComplaintReviewStartedEvent(complaint.id(), complaint.serviceRequestId()));
        return reload(complaint.id());
    }

    @Override
    @Transactional
    public Complaint close(final long accountId, final CloseComplaintCommand command) {
        final var normalizedNote = validateDecisionNote(command.decisionNote());
        final var complaint = requireComplaint(command.complaintId());
        if (!complaint.canClose()) {
            throw conflict(ComplaintStateConflictException.ALREADY_CLOSED);
        }
        final var now = clock.instant();
        requireApplied(
                repository.close(
                        complaint.id(),
                        accountId,
                        command.decision(),
                        normalizedNote,
                        now
                ),
                ComplaintStateConflictException.ALREADY_CLOSED
        );
        assignmentPort.resolveDispute(
                complaint.assignmentId(),
                complaint.serviceRequestId(),
                command.decision() == ComplaintDecision.UPHELD,
                now
        );
        eventPublisher.publishEvent(
                new ComplaintClosedEvent(complaint.id(), complaint.serviceRequestId(), command.decision()));
        return reload(complaint.id());
    }

    private Complaint requireComplaint(final long complaintId) {
        return repository.findById(complaintId)
                .orElseThrow(() -> ComplaintNotFoundException.complaint(complaintId));
    }

    private Complaint reload(final long complaintId) {
        return repository.findById(complaintId)
                .orElseThrow(() -> new IllegalStateException("Stored complaint not found: " + complaintId));
    }

    private static void requireApplied(final boolean applied, final String message) {
        if (!applied) {
            throw conflict(message);
        }
    }

    private static ComplaintStateConflictException conflict(final String message) {
        return new ComplaintStateConflictException(message);
    }

    private static String validateDecisionNote(final String note) {
        final var normalized = note.trim();
        if (normalized.isEmpty()) {
            throw invalidDecisionNote(DECISION_NOTE_BLANK);
        }
        if (normalized.length() > MAX_DECISION_NOTE_LENGTH) {
            throw invalidDecisionNote(DECISION_NOTE_TOO_LONG);
        }
        return normalized;
    }

    private static ComplaintValidationException invalidDecisionNote(final String message) {
        return new ComplaintValidationException(List.of(new FieldViolation("decisionNote", message)));
    }
}
