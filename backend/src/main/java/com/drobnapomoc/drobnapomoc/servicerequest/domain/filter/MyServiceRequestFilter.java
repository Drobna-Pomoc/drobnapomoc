package com.drobnapomoc.drobnapomoc.servicerequest.domain.filter;

import com.drobnapomoc.drobnapomoc.servicerequest.domain.ServiceRequestStatus;
import org.jspecify.annotations.Nullable;

import java.util.Set;

public record MyServiceRequestFilter(Set<ServiceRequestStatus> statuses) {

    public MyServiceRequestFilter(final @Nullable Set<ServiceRequestStatus> statuses) {
        this.statuses = statuses == null ? Set.of() : Set.copyOf(statuses);
    }
}
