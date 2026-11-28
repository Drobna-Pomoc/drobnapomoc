package com.drobnapomoc.drobnapomoc.offer.domain;

import com.drobnapomoc.drobnapomoc.shared.domain.DecisionChannel;
import org.jspecify.annotations.Nullable;

import java.time.Instant;
import java.util.Objects;

public record Offer(
        long id,
        long serviceRequestId,
        OfferContractor contractor,
        long priceMinor,
        Instant proposedStart,
        @Nullable Integer estimatedDurationMinutes,
        @Nullable String message,
        OfferStatus status,
        Instant submittedAt,
        @Nullable Instant decidedAt,
        @Nullable DecisionChannel decidedVia
) {

    public Offer {
        Objects.requireNonNull(contractor, "Contractor cannot be null");
        Objects.requireNonNull(proposedStart, "ProposedStart cannot be null");
        Objects.requireNonNull(status, "Status cannot be null");
        Objects.requireNonNull(submittedAt, "SubmittedAt cannot be null");
        if (priceMinor <= 0) {
            throw new IllegalArgumentException("PriceMinor must be positive");
        }
        if (estimatedDurationMinutes != null && estimatedDurationMinutes <= 0) {
            throw new IllegalArgumentException("EstimatedDurationMinutes must be positive");
        }
    }

    public boolean isSubmitted() {
        return status == OfferStatus.SUBMITTED;
    }
}
