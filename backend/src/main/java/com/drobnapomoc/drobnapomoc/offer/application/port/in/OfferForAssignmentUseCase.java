package com.drobnapomoc.drobnapomoc.offer.application.port.in;

import java.time.Instant;

public interface OfferForAssignmentUseCase {

    /**
     * Moves an accepted offer to {@code CANCELLED} when its assignment is cancelled.
     *
     * @return {@code true} if the offer was accepted and updated, {@code false} otherwise
     */
    boolean cancelAccepted(long offerId, Instant now);
}
