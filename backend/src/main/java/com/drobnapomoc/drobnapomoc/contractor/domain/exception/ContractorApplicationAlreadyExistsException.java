package com.drobnapomoc.drobnapomoc.contractor.domain.exception;

public class ContractorApplicationAlreadyExistsException extends RuntimeException {

    public ContractorApplicationAlreadyExistsException(final long accountId) {
        super("Contractor application already exists for account: " + accountId);
    }
}
