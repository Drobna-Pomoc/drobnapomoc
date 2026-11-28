package com.drobnapomoc.drobnapomoc.assignment.domain.exception;

import java.util.List;

public class AssignmentValidationException extends RuntimeException {

    private final List<AssignmentFieldViolation> violations;

    public AssignmentValidationException(final List<AssignmentFieldViolation> violations) {
        super("Assignment failed validation: " + violations);
        this.violations = List.copyOf(violations);
    }

    public List<AssignmentFieldViolation> violations() {
        return violations;
    }
}
