package com.drobnapomoc.drobnapomoc.contractor.domain;

public record ContractorAccount(
        long id,
        String email,
        String firstName,
        String lastName,
        String phone
) {
}
