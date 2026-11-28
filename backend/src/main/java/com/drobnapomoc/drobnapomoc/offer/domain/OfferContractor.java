package com.drobnapomoc.drobnapomoc.offer.domain;

import java.util.Objects;

public record OfferContractor(
        long id,
        String firstName,
        String lastName
) {

    public OfferContractor {
        Objects.requireNonNull(firstName, "FirstName cannot be null");
        Objects.requireNonNull(lastName, "LastName cannot be null");
        if (id < 1) {
            throw new IllegalArgumentException("Contractor id must be positive");
        }
        if (firstName.isBlank()) {
            throw new IllegalArgumentException("FirstName cannot be blank");
        }
        if (lastName.isBlank()) {
            throw new IllegalArgumentException("LastName cannot be blank");
        }
    }
}
