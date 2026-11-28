package com.drobnapomoc.drobnapomoc.assignment.application.command;

import java.time.Instant;
import java.util.Objects;

public record CreateAssignmentCommand(
        long offerId,
        long serviceRequestId,
        long contractorId,
        long priceMinor,
        Instant scheduledStart,
        Instant createdAt
) {

    public CreateAssignmentCommand {
        Objects.requireNonNull(scheduledStart, "ScheduledStart cannot be null");
        Objects.requireNonNull(createdAt, "CreatedAt cannot be null");
    }
}
