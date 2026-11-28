package com.drobnapomoc.drobnapomoc.servicerequest.domain.event;

import java.time.Instant;
import java.util.List;
import java.util.Objects;

/** Published synchronously when service requests are cancelled or expire; their open offers are closed with them. */
public record ServiceRequestsClosedEvent(List<Long> serviceRequestIds, Instant closedAt) {

    public ServiceRequestsClosedEvent {
        serviceRequestIds = List.copyOf(serviceRequestIds);
        Objects.requireNonNull(closedAt, "ClosedAt cannot be null");
    }
}
