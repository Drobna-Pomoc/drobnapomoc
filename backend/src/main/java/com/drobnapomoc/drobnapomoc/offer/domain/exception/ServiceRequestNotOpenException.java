package com.drobnapomoc.drobnapomoc.offer.domain.exception;

public class ServiceRequestNotOpenException extends RuntimeException {

    public ServiceRequestNotOpenException(final long serviceRequestId) {
        super("Service request is not open for offers: " + serviceRequestId);
    }
}
