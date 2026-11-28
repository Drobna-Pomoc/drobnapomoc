package com.drobnapomoc.drobnapomoc.servicerequest.domain.exception;

public class ServiceRequestNotCancellableException extends RuntimeException {

    public ServiceRequestNotCancellableException(final long serviceRequestId) {
        super("Service request is not open and cannot be cancelled: " + serviceRequestId);
    }
}
