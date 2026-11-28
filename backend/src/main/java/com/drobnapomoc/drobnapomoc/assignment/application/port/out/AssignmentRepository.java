package com.drobnapomoc.drobnapomoc.assignment.application.port.out;

import com.drobnapomoc.drobnapomoc.assignment.domain.Assignment;
import com.drobnapomoc.drobnapomoc.assignment.domain.AssignmentStatus;
import com.drobnapomoc.drobnapomoc.assignment.domain.DecisionChannel;
import com.drobnapomoc.drobnapomoc.assignment.domain.NewAssignment;
import org.jspecify.annotations.Nullable;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.Set;

/**
 * Every state change is a conditional update guarded by the current status; {@code false} means the assignment was
 * not in a status the change starts from (e.g. a concurrent action won).
 */
public interface AssignmentRepository {

    Assignment create(NewAssignment assignment);

    Optional<Assignment> findById(long id);

    Optional<Assignment> findByIdAndContractor(long id, long contractorId);

    /** The not-cancelled assignment of a request created by {@code creatorId}. */
    Optional<Assignment> findActiveByRequestAndCreator(long serviceRequestId, long creatorId);

    /** Newest first, including cancelled. */
    List<Assignment> findByContractor(long contractorId);

    /** Newest first, including cancelled; optional status filter when non-null. */
    List<Assignment> findAll(@Nullable AssignmentStatus status);

    /** {@code ASSIGNED -> IN_PROGRESS}. */
    boolean markStarted(long id, Instant now);

    /** {@code ASSIGNED | IN_PROGRESS -> WORK_CONFIRMED} (yes) or {@code UNDER_REVIEW} (no). */
    boolean confirmWork(long id, boolean workDone, Instant now, DecisionChannel via);

    /** {@code WORK_CONFIRMED -> COMPLETED} (yes) or {@code DISPUTED} (no). */
    boolean confirmQuality(long id, boolean qualityOk, Instant now, DecisionChannel via);

    /** Any status in {@code from} {@code -> CANCELLED}. */
    boolean cancel(long id, Set<AssignmentStatus> from, long cancelledBy, String reason, Instant now);
}
