package com.drobnapomoc.drobnapomoc.offer.domain.exception;

public class OfferNotFoundException extends RuntimeException {

    public OfferNotFoundException(final String message) {
        super(message);
    }

    public static OfferNotFoundException offer(final long offerId) {
        return new OfferNotFoundException("Offer not found: " + offerId);
    }

    public static OfferNotFoundException serviceRequest(final long serviceRequestId) {
        return new OfferNotFoundException("Service request not found: " + serviceRequestId);
    }
}
