package com.drobnapomoc.drobnapomoc.shared.persistence;

import lombok.Getter;
import lombok.RequiredArgsConstructor;

@Getter
@RequiredArgsConstructor
public enum ClientColumn {
    ID("id"),
    ACCOUNT_ID("account_id"),
    FIRST_NAME("first_name"),
    LAST_NAME("last_name"),
    PHONE("phone"),
    STREET("street"),
    HOUSE_NUMBER("house_number"),
    APARTMENT_NUMBER("apartment_number"),
    POSTAL_CODE("postal_code"),
    DISTRICT_ID("district_id"),
    CREATED_AT("created_at"),
    ANONYMIZED_AT("anonymized_at");

    private final String column;
}
