package com.drobnapomoc.drobnapomoc.complaint.domain;

import org.jspecify.annotations.Nullable;

import java.time.Instant;
import java.util.Objects;

public record Complaint(
        long id,
        long assignmentId,
        long serviceRequestId,
        long contractorId,
        ComplaintStatus status,
        String description,
        @Nullable Long openedBy,
        @Nullable Long handledBy,
        @Nullable ComplaintDecision decision,
        @Nullable String decisionNote,
        Instant openedAt,
        @Nullable Instant closedAt
) {

    public Complaint {
        Objects.requireNonNull(status, "Status cannot be null");
        Objects.requireNonNull(description, "Description cannot be null");
        Objects.requireNonNull(openedAt, "OpenedAt cannot be null");
    }

    public boolean canStartReview() {
        return status == ComplaintStatus.OPEN;
    }

    public boolean canClose() {
        return status == ComplaintStatus.OPEN || status == ComplaintStatus.IN_REVIEW;
    }
}
