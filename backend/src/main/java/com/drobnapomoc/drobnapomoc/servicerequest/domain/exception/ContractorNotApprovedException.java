package com.drobnapomoc.drobnapomoc.servicerequest.domain.exception;

public class ContractorNotApprovedException extends RuntimeException {

    public ContractorNotApprovedException(final long contractorId) {
        super("Contractor is not approved: " + contractorId);
    }
}
