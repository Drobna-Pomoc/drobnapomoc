package com.drobnapomoc.drobnapomoc.servicerequest.domain.filter;

import org.jspecify.annotations.Nullable;

import java.util.Set;

public record PlaceFilter(Set<Long> cityIds, Set<Long> districtIds) {

    public PlaceFilter(final @Nullable Set<Long> cityIds, final @Nullable Set<Long> districtIds) {
        this.cityIds = cityIds == null ? Set.of() : Set.copyOf(cityIds);
        this.districtIds = districtIds == null ? Set.of() : Set.copyOf(districtIds);
    }
}
