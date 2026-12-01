package com.drobnapomoc.drobnapomoc.servicerequest.domain.filter;

import org.jspecify.annotations.Nullable;

import java.util.Objects;
import java.util.Set;

public record OpenServiceRequestFilter(Set<Long> categoryIds, PlaceFilter place, AvailabilityRange availability) {

    public OpenServiceRequestFilter(
            final @Nullable Set<Long> categoryIds,
            final PlaceFilter place,
            final AvailabilityRange availability
    ) {
        this.categoryIds = categoryIds == null ? Set.of() : Set.copyOf(categoryIds);
        this.place = Objects.requireNonNull(place, "Place cannot be null");
        this.availability = Objects.requireNonNull(availability, "Availability cannot be null");
    }
}
