package com.drobnapomoc.drobnapomoc.servicerequest.domain.filter;

import com.drobnapomoc.drobnapomoc.servicerequest.domain.ServiceRequestStatus;
import org.jspecify.annotations.Nullable;

import java.util.Objects;
import java.util.Set;

public record AdminServiceRequestFilter(
        Set<ServiceRequestStatus> statuses,
        Set<Long> categoryIds,
        PlaceFilter place,
        AvailabilityRange availability,
        @Nullable Long clientId,
        @Nullable ClientSearch client
) {

    public AdminServiceRequestFilter(
            final @Nullable Set<ServiceRequestStatus> statuses,
            final @Nullable Set<Long> categoryIds,
            final PlaceFilter place,
            final AvailabilityRange availability,
            final @Nullable Long clientId,
            final @Nullable ClientSearch client
    ) {
        this.statuses = statuses == null ? Set.of() : Set.copyOf(statuses);
        this.categoryIds = categoryIds == null ? Set.of() : Set.copyOf(categoryIds);
        this.place = Objects.requireNonNull(place, "Place cannot be null");
        this.availability = Objects.requireNonNull(availability, "Availability cannot be null");
        this.clientId = clientId;
        this.client = client;
    }
}
