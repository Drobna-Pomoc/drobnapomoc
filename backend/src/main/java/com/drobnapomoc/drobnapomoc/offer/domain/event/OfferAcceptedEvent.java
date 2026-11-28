package com.drobnapomoc.drobnapomoc.offer.domain.event;

import java.time.Instant;
import java.util.Objects;

public record OfferAcceptedEvent(
        long offerId,
        long serviceRequestId,
        long contractorId,
        long priceMinor,
        Instant proposedStart,
        Instant acceptedAt
) {

    public OfferAcceptedEvent {
        Objects.requireNonNull(proposedStart, "ProposedStart cannot be null");
        Objects.requireNonNull(acceptedAt, "AcceptedAt cannot be null");
    }
}
