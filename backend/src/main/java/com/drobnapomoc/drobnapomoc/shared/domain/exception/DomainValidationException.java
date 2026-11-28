package com.drobnapomoc.drobnapomoc.shared.domain.exception;

import java.util.List;

public abstract class DomainValidationException extends RuntimeException {

    private final List<FieldViolation> violations;

    protected DomainValidationException(final String message, final List<FieldViolation> violations) {
        super(message);
        this.violations = List.copyOf(violations);
    }

    public List<FieldViolation> violations() {
        return violations;
    }
}
