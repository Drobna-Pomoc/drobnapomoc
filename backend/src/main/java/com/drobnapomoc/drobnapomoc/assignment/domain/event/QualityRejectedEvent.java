package com.drobnapomoc.drobnapomoc.assignment.domain.event;

import org.jspecify.annotations.Nullable;

import java.time.Instant;
import java.util.Objects;

public record QualityRejectedEvent(
        long assignmentId,
        long serviceRequestId,
        @Nullable Long openedBy,
        String description,
        Instant openedAt
) {

    public QualityRejectedEvent {
        Objects.requireNonNull(description, "Description cannot be null");
        Objects.requireNonNull(openedAt, "OpenedAt cannot be null");
    }
}
