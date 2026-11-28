package com.drobnapomoc.drobnapomoc.assignment.domain;

import org.jspecify.annotations.Nullable;

import java.time.Instant;
import java.util.Objects;
import java.util.Set;

/**
 * An accepted offer turned into a visit. {@code client} and {@code visitCode} are {@code null} only in the
 * contractor's view of a cancelled assignment (see {@link #forContractor()}).
 */
public record Assignment(
        long id,
        AssignmentStatus status,
        long serviceRequestId,
        long offerId,
        long categoryId,
        String description,
        @Nullable Instant preferredFrom,
        @Nullable Instant preferredTo,
        @Nullable AssignmentClient client,
        AssignmentContractor contractor,
        Instant scheduledStart,
        long priceMinor,
        @Nullable String visitCode,
        @Nullable Instant startedAt,
        @Nullable Boolean workDone,
        @Nullable Instant workDoneAt,
        @Nullable DecisionChannel workDoneVia,
        @Nullable Boolean qualityOk,
        @Nullable Instant qualityAt,
        @Nullable DecisionChannel qualityVia,
        @Nullable Instant cancelledAt,
        @Nullable String cancelReason,
        Instant createdAt
) {

    /** Statuses from which the creator or the contractor may cancel. */
    public static final Set<AssignmentStatus> PARTICIPANT_CANCELLABLE =
            Set.of(AssignmentStatus.ASSIGNED, AssignmentStatus.IN_PROGRESS);

    /** Statuses from which a consultant or admin may cancel. */
    public static final Set<AssignmentStatus> CONSULTANT_CANCELLABLE =
            Set.of(AssignmentStatus.ASSIGNED, AssignmentStatus.IN_PROGRESS, AssignmentStatus.UNDER_REVIEW);

    public Assignment {
        Objects.requireNonNull(status, "Status cannot be null");
        Objects.requireNonNull(description, "Description cannot be null");
        Objects.requireNonNull(contractor, "Contractor cannot be null");
        Objects.requireNonNull(scheduledStart, "ScheduledStart cannot be null");
        Objects.requireNonNull(createdAt, "CreatedAt cannot be null");
    }

    public boolean canStart() {
        return status == AssignmentStatus.ASSIGNED;
    }

    public boolean canConfirmWork() {
        return status == AssignmentStatus.ASSIGNED || status == AssignmentStatus.IN_PROGRESS;
    }

    public boolean canConfirmQuality() {
        return status == AssignmentStatus.WORK_CONFIRMED;
    }

    public boolean canBeCancelledByParticipant() {
        return PARTICIPANT_CANCELLABLE.contains(status);
    }

    public boolean canBeCancelledByConsultant() {
        return CONSULTANT_CANCELLABLE.contains(status);
    }

    /** The contractor loses the client's data and the visit code once the assignment is cancelled. */
    public Assignment forContractor() {
        if (status != AssignmentStatus.CANCELLED) {
            return this;
        }
        return new Assignment(
                id, status, serviceRequestId, offerId, categoryId, description, preferredFrom, preferredTo,
                null, contractor, scheduledStart, priceMinor, null, startedAt,
                workDone, workDoneAt, workDoneVia, qualityOk, qualityAt, qualityVia,
                cancelledAt, cancelReason, createdAt
        );
    }
}
