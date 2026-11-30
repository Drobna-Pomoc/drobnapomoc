package com.drobnapomoc.drobnapomoc.caregiver.application.command;

import org.jspecify.annotations.Nullable;

import java.util.Objects;

public record UpdateCaregiverClientCommand(
        long linkId,
        String firstName,
        String lastName,
        String street,
        String houseNumber,
        @Nullable String apartmentNumber,
        String postalCode,
        long districtId
) {

    public UpdateCaregiverClientCommand {
        Objects.requireNonNull(firstName, "FirstName cannot be null");
        Objects.requireNonNull(lastName, "LastName cannot be null");
        Objects.requireNonNull(street, "Street cannot be null");
        Objects.requireNonNull(houseNumber, "HouseNumber cannot be null");
        Objects.requireNonNull(postalCode, "PostalCode cannot be null");
    }
}
