package com.drobnapomoc.drobnapomoc.offer.domain.exception;

import java.util.List;

public class OfferValidationException extends RuntimeException {

    private final List<OfferFieldViolation> violations;

    public OfferValidationException(final List<OfferFieldViolation> violations) {
        super("Offer failed validation: " + violations);
        this.violations = List.copyOf(violations);
    }

    public List<OfferFieldViolation> violations() {
        return violations;
    }
}
