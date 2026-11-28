package com.drobnapomoc.drobnapomoc.contractor.domain.exception;

public class ContractorProfileNotApprovedException extends RuntimeException {

    public ContractorProfileNotApprovedException(final long accountId) {
        super("Contractor profile is not approved for account: " + accountId);
    }
}
