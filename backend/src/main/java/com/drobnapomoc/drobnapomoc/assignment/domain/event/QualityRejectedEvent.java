package com.drobnapomoc.drobnapomoc.assignment.domain.event;

import java.time.Instant;
import java.util.Objects;

public record QualityRejectedEvent(
        long assignmentId,
        long serviceRequestId,
        long openedBy,
        String description,
        Instant openedAt
) {

    public QualityRejectedEvent {
        Objects.requireNonNull(description, "Description cannot be null");
        Objects.requireNonNull(openedAt, "OpenedAt cannot be null");
    }
}
