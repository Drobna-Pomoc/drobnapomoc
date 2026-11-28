package com.drobnapomoc.drobnapomoc.offer.domain.exception;

public class ContractorNotApprovedException extends RuntimeException {

    public ContractorNotApprovedException(final long contractorId) {
        super("Contractor profile is not approved: " + contractorId);
    }
}
