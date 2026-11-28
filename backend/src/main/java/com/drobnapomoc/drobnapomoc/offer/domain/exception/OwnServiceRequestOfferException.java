package com.drobnapomoc.drobnapomoc.offer.domain.exception;

public class OwnServiceRequestOfferException extends RuntimeException {

    public OwnServiceRequestOfferException(final long serviceRequestId, final long contractorId) {
        super("Contractor " + contractorId + " cannot submit an offer for their own service request " + serviceRequestId);
    }
}
