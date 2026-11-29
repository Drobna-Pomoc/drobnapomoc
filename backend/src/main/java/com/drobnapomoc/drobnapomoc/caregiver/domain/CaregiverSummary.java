package com.drobnapomoc.drobnapomoc.caregiver.domain;

import java.util.Objects;

public record CaregiverSummary(
        long id,
        String firstName,
        String lastName,
        String phone
) {

    public CaregiverSummary {
        Objects.requireNonNull(firstName, "FirstName cannot be null");
        Objects.requireNonNull(lastName, "LastName cannot be null");
        Objects.requireNonNull(phone, "Phone cannot be null");
    }
}
