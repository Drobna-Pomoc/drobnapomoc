package com.drobnapomoc.drobnapomoc.shared.persistence;

import lombok.Getter;
import lombok.RequiredArgsConstructor;

@Getter
@RequiredArgsConstructor
public enum AccountColumn {
    ID("id"),
    EMAIL("email"),
    PASSWORD_HASH("password_hash"),
    FIRST_NAME("first_name"),
    LAST_NAME("last_name"),
    PHONE("phone"),
    STATUS("status"),
    CREATED_AT("created_at"),
    ANONYMIZED_AT("anonymized_at");

    private final String column;
}
