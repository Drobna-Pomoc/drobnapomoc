package com.drobnapomoc.drobnapomoc.contractor.domain.exception;

import com.drobnapomoc.drobnapomoc.contractor.domain.ContractorVerificationStatus;

public class InvalidVerificationTransitionException extends RuntimeException {

    public InvalidVerificationTransitionException(
            final long accountId,
            final ContractorVerificationStatus from,
            final ContractorVerificationStatus to
    ) {
        super("Cannot transition contractor " + accountId + " from " + from + " to " + to);
    }
}
