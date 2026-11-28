package com.drobnapomoc.drobnapomoc.servicerequest.domain.exception;

import com.drobnapomoc.drobnapomoc.shared.domain.exception.DomainValidationException;
import com.drobnapomoc.drobnapomoc.shared.domain.exception.FieldViolation;

import java.util.List;

public class ServiceRequestValidationException extends DomainValidationException {

    public ServiceRequestValidationException(final List<FieldViolation> violations) {
        super("Service request failed validation: " + violations, violations);
    }
}
