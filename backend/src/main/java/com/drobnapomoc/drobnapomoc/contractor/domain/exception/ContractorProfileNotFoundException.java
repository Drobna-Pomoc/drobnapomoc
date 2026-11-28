package com.drobnapomoc.drobnapomoc.contractor.domain.exception;

public class ContractorProfileNotFoundException extends RuntimeException {

    public ContractorProfileNotFoundException(final long accountId) {
        super("Contractor profile not found for account: " + accountId);
    }
}
