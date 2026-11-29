package com.drobnapomoc.drobnapomoc.assignment.domain.event;

import java.time.Instant;
import java.util.Objects;

/** Published synchronously when P1 is recorded, through any channel. */
public record WorkConfirmedEvent(long assignmentId, long serviceRequestId, boolean workDone, Instant confirmedAt) {

    public WorkConfirmedEvent {
        Objects.requireNonNull(confirmedAt, "ConfirmedAt cannot be null");
    }
}
