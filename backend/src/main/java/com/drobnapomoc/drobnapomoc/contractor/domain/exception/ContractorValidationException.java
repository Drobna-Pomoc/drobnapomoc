package com.drobnapomoc.drobnapomoc.contractor.domain.exception;

import com.drobnapomoc.drobnapomoc.shared.domain.exception.DomainValidationException;
import com.drobnapomoc.drobnapomoc.shared.domain.exception.FieldViolation;

import java.util.List;

public class ContractorValidationException extends DomainValidationException {

    public ContractorValidationException(final List<FieldViolation> violations) {
        super("Contractor failed validation: " + violations, violations);
    }
}
