package com.drobnapomoc.drobnapomoc.assignment.domain;

import java.time.Instant;
import java.util.Objects;

public record NewAssignment(
        long serviceRequestId,
        long offerId,
        long contractorId,
        Instant scheduledStart,
        long priceMinor,
        String visitCode,
        Instant createdAt
) {

    public NewAssignment {
        Objects.requireNonNull(scheduledStart, "ScheduledStart cannot be null");
        Objects.requireNonNull(visitCode, "VisitCode cannot be null");
        Objects.requireNonNull(createdAt, "CreatedAt cannot be null");
    }
}
