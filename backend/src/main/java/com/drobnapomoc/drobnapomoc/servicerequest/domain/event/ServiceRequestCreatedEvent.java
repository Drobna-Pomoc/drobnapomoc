package com.drobnapomoc.drobnapomoc.servicerequest.domain.event;

import com.drobnapomoc.drobnapomoc.servicerequest.domain.NotifyTarget;

import java.time.Instant;
import java.util.Objects;

public record ServiceRequestCreatedEvent(long serviceRequestId, NotifyTarget notifyTarget, Instant createdAt) {

    public ServiceRequestCreatedEvent {
        Objects.requireNonNull(notifyTarget, "NotifyTarget cannot be null");
        Objects.requireNonNull(createdAt, "CreatedAt cannot be null");
    }
}
