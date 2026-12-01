package com.drobnapomoc.drobnapomoc.auth.application.dto;

import java.util.Objects;

public record AccountSummaryDto(
        long id,
        String firstName,
        String lastName,
        String phone
) {

    public AccountSummaryDto {
        Objects.requireNonNull(firstName, "FirstName cannot be null");
        Objects.requireNonNull(lastName, "LastName cannot be null");
        Objects.requireNonNull(phone, "Phone cannot be null");
    }
}
