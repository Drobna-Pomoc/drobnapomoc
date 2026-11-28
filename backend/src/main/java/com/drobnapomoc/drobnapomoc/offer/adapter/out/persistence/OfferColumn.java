package com.drobnapomoc.drobnapomoc.offer.adapter.out.persistence;

import lombok.Getter;
import lombok.RequiredArgsConstructor;

@Getter
@RequiredArgsConstructor
enum OfferColumn {
    ID("id"),
    REQUEST_ID("request_id"),
    CONTRACTOR_ID("contractor_id"),
    PRICE_MINOR("price_minor"),
    PROPOSED_START("proposed_start"),
    ESTIMATED_DURATION_MINUTES("estimated_duration_minutes"),
    MESSAGE("message"),
    STATUS("status"),
    SUBMITTED_AT("submitted_at"),
    DECIDED_AT("decided_at"),
    DECIDED_VIA("decided_via");

    private final String column;
}
