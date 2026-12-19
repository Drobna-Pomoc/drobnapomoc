package com.drobnapomoc.drobnapomoc.consent.adapter.out.persistence;

import lombok.Getter;
import lombok.RequiredArgsConstructor;

@Getter
@RequiredArgsConstructor
enum ConsentColumn {
    ID("id"),
    TYPE("type"),
    SOURCE("source"),
    ACCOUNT_ID("account_id"),
    CLIENT_ID("client_id"),
    RECORDED_BY("recorded_by"),
    POLICY_VERSION("policy_version"),
    GIVEN_AT("given_at"),
    WITHDRAWN_AT("withdrawn_at");

    private final String column;
}
