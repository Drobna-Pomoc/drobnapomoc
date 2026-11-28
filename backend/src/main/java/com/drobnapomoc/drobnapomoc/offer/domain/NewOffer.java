package com.drobnapomoc.drobnapomoc.offer.domain;

import org.jspecify.annotations.Nullable;

import java.time.Instant;
import java.util.Objects;

public record NewOffer(
        long serviceRequestId,
        long contractorId,
        long priceMinor,
        Instant proposedStart,
        @Nullable Integer estimatedDurationMinutes,
        @Nullable String message
) {

    public NewOffer {
        Objects.requireNonNull(proposedStart, "ProposedStart cannot be null");
        if (serviceRequestId < 1) {
            throw new IllegalArgumentException("ServiceRequestId must be positive");
        }
        if (contractorId < 1) {
            throw new IllegalArgumentException("ContractorId must be positive");
        }
        if (priceMinor <= 0) {
            throw new IllegalArgumentException("PriceMinor must be positive");
        }
        if (estimatedDurationMinutes != null && estimatedDurationMinutes <= 0) {
            throw new IllegalArgumentException("EstimatedDurationMinutes must be positive");
        }
    }
}
