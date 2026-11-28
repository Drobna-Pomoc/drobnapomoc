package com.drobnapomoc.drobnapomoc.offer.domain.exception;

public class ActiveOfferAlreadyExistsException extends RuntimeException {

    public ActiveOfferAlreadyExistsException(final long serviceRequestId, final long contractorId) {
        super("Active offer already exists for request " + serviceRequestId + " and contractor " + contractorId);
    }
}
