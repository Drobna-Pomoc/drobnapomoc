package com.drobnapomoc.drobnapomoc.caregiver.adapter.out.persistence;

import lombok.Getter;
import lombok.RequiredArgsConstructor;

@Getter
@RequiredArgsConstructor
enum CaregiverLinkColumn {
    ID("id"),
    CLIENT_ID("client_id"),
    CAREGIVER_ID("caregiver_id"),
    STATUS("status"),
    CREATED_AT("created_at"),
    DECIDED_AT("decided_at"),
    REVOKED_AT("revoked_at"),
    CAREGIVER_FIRST_NAME("caregiver_first_name"),
    CAREGIVER_LAST_NAME("caregiver_last_name"),
    CAREGIVER_PHONE("caregiver_phone");

    private final String column;
}
