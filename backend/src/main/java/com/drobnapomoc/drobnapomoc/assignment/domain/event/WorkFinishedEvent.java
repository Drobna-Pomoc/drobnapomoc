package com.drobnapomoc.drobnapomoc.assignment.domain.event;

import java.time.Instant;
import java.util.Objects;

/** Published synchronously when the contractor marks the work as finished. */
public record WorkFinishedEvent(long assignmentId, long serviceRequestId, Instant finishedAt) {

    public WorkFinishedEvent {
        Objects.requireNonNull(finishedAt, "FinishedAt cannot be null");
    }
}
