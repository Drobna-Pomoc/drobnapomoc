package com.drobnapomoc.drobnapomoc.caregiver.domain.exception;

import com.drobnapomoc.drobnapomoc.shared.domain.exception.DomainValidationException;
import com.drobnapomoc.drobnapomoc.shared.domain.exception.FieldViolation;

import java.util.List;

public final class CaregiverValidationException extends DomainValidationException {

    public CaregiverValidationException(final List<FieldViolation> violations) {
        super("Caregiver validation failed: " + violations, violations);
    }
}
