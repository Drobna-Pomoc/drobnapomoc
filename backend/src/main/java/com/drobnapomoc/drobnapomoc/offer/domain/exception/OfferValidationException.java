package com.drobnapomoc.drobnapomoc.offer.domain.exception;

import com.drobnapomoc.drobnapomoc.shared.domain.exception.DomainValidationException;
import com.drobnapomoc.drobnapomoc.shared.domain.exception.FieldViolation;

import java.util.List;

public class OfferValidationException extends DomainValidationException {

    public OfferValidationException(final List<FieldViolation> violations) {
        super("Offer failed validation: " + violations, violations);
    }
}
