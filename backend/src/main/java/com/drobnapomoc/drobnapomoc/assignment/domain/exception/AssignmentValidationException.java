package com.drobnapomoc.drobnapomoc.assignment.domain.exception;

import com.drobnapomoc.drobnapomoc.shared.domain.exception.DomainValidationException;
import com.drobnapomoc.drobnapomoc.shared.domain.exception.FieldViolation;

import java.util.List;

public class AssignmentValidationException extends DomainValidationException {

    public AssignmentValidationException(final List<FieldViolation> violations) {
        super("Assignment failed validation: " + violations, violations);
    }
}
