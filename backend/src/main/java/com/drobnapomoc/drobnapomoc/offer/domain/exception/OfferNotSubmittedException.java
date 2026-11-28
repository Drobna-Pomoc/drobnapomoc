package com.drobnapomoc.drobnapomoc.offer.domain.exception;

public class OfferNotSubmittedException extends RuntimeException {

    public OfferNotSubmittedException(final long offerId) {
        super("Offer is not in SUBMITTED status: " + offerId);
    }
}
