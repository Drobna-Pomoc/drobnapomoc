package com.drobnapomoc.drobnapomoc.offer.domain.exception;

import java.util.Objects;

/**
 * A business rule violation of one input field on an offer request.
 */
public record OfferFieldViolation(String field, String message) {

    public OfferFieldViolation {
        Objects.requireNonNull(field, "Field cannot be null");
        Objects.requireNonNull(message, "Message cannot be null");
    }
}
