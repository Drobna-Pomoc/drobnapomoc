package com.drobnapomoc.drobnapomoc.offer.domain.event;

import java.time.Instant;
import java.util.Objects;

/**
 * Published synchronously inside the transaction that accepts an offer. The {@code assignment} module listens to it
 * ({@code OfferAcceptedListener}) and creates the assignment in the same transaction, so a failure there rolls back the
 * acceptance. Listeners must stay synchronous.
 */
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
