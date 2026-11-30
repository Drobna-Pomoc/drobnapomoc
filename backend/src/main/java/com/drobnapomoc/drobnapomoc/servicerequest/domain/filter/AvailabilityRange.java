package com.drobnapomoc.drobnapomoc.servicerequest.domain.filter;

import org.jspecify.annotations.Nullable;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;

public record AvailabilityRange(@Nullable LocalDate from, @Nullable LocalDate to) {

    private static final ZoneId WARSAW = ZoneId.of("Europe/Warsaw");

    public AvailabilityRange {
        if (from != null && to != null && from.isAfter(to)) {
            throw new IllegalArgumentException("availableFrom must not be after availableTo");
        }
    }

    public static AvailabilityRange any() {
        return new AvailabilityRange(null, null);
    }

    public @Nullable Instant startsAt() {
        return from == null ? null : from.atStartOfDay(WARSAW).toInstant();
    }

    public @Nullable Instant endsBefore() {
        return to == null ? null : to.plusDays(1).atStartOfDay(WARSAW).toInstant();
    }
}
