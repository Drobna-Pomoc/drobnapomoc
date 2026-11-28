package com.drobnapomoc.drobnapomoc.shared.persistence;

import lombok.Getter;
import lombok.RequiredArgsConstructor;

@Getter
@RequiredArgsConstructor
public enum ServiceRequestColumn {
    ID("id"),
    CLIENT_ID("client_id"),
    CATEGORY_ID("category_id"),
    DESCRIPTION("description"),
    PREFERRED_FROM("preferred_from"),
    PREFERRED_TO("preferred_to"),
    NOTIFY_TARGET("notify_target"),
    ESTIMATE_MIN_MINOR("estimate_min_minor"),
    ESTIMATE_MAX_MINOR("estimate_max_minor"),
    ESTIMATED_AT("estimated_at"),
    EXPIRES_AT("expires_at"),
    STATUS("status"),
    CHANNEL("channel"),
    CREATED_BY("created_by"),
    CANCEL_REASON("cancel_reason"),
    CREATED_AT("created_at"),
    UPDATED_AT("updated_at");

    private final String column;
}
