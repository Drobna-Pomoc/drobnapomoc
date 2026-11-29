package com.drobnapomoc.drobnapomoc.complaint.domain.exception;

import com.drobnapomoc.drobnapomoc.shared.domain.exception.DomainValidationException;
import com.drobnapomoc.drobnapomoc.shared.domain.exception.FieldViolation;

import java.util.List;

public final class ComplaintValidationException extends DomainValidationException {

    public ComplaintValidationException(final List<FieldViolation> violations) {
        super("Complaint failed validation: " + violations, violations);
    }
}
