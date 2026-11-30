package com.drobnapomoc.drobnapomoc.accesslink.adapter.out.persistence;

import lombok.Getter;
import lombok.RequiredArgsConstructor;

@Getter
@RequiredArgsConstructor
enum AccessTokenColumn {
    ID("id"),
    TOKEN_HASH("token_hash"),
    PURPOSE("purpose"),
    REQUEST_ID("request_id"),
    ASSIGNMENT_ID("assignment_id"),
    CAREGIVER_LINK_ID("caregiver_link_id"),
    EXPIRES_AT("expires_at"),
    USED_AT("used_at"),
    REVOKED_AT("revoked_at"),
    CREATED_AT("created_at");

    private final String column;
}
