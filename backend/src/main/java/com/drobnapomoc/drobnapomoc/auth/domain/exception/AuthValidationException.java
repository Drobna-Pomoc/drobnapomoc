package com.drobnapomoc.drobnapomoc.auth.domain.exception;

import com.drobnapomoc.drobnapomoc.shared.domain.exception.DomainValidationException;
import com.drobnapomoc.drobnapomoc.shared.domain.exception.FieldViolation;

import java.util.List;

public class AuthValidationException extends DomainValidationException {

    public AuthValidationException(final List<FieldViolation> violations) {
        super("Auth validation failed: " + violations, violations);
    }
}
