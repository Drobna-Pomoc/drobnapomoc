package com.drobnapomoc.drobnapomoc.assignment.domain;

import java.util.Objects;

public record AssignmentContractor(
        long id,
        String firstName,
        String lastName,
        String phone
) {

    public AssignmentContractor {
        Objects.requireNonNull(firstName, "FirstName cannot be null");
        Objects.requireNonNull(lastName, "LastName cannot be null");
        Objects.requireNonNull(phone, "Phone cannot be null");
    }
}
