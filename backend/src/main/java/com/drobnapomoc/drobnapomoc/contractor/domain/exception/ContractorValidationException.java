package com.drobnapomoc.drobnapomoc.contractor.domain.exception;

import java.util.List;

public class ContractorValidationException extends RuntimeException {

    private final List<ContractorFieldViolation> violations;

    public ContractorValidationException(final List<ContractorFieldViolation> violations) {
        super("Contractor validation failed with " + violations.size() + " violation(s)");
        this.violations = List.copyOf(violations);
    }

    public List<ContractorFieldViolation> violations() {
        return violations;
    }
}
