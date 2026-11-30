package com.drobnapomoc.drobnapomoc.offer.domain.event;

import java.time.Instant;
import java.util.Objects;

public record OfferSubmittedEvent(long offerId, long serviceRequestId, Instant submittedAt) {

    public OfferSubmittedEvent {
        Objects.requireNonNull(submittedAt, "SubmittedAt cannot be null");
    }
}
