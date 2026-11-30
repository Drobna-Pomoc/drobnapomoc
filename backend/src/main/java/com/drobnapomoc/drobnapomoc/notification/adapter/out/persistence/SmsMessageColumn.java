package com.drobnapomoc.drobnapomoc.notification.adapter.out.persistence;

import lombok.Getter;
import lombok.RequiredArgsConstructor;

@Getter
@RequiredArgsConstructor
enum SmsMessageColumn {
    ID("id"),
    KIND("kind"),
    PHONE("phone"),
    BODY("body"),
    STATUS("status"),
    PROVIDER_MESSAGE_ID("provider_message_id"),
    REQUEST_ID("request_id"),
    CAREGIVER_LINK_ID("caregiver_link_id"),
    ATTEMPTS("attempts"),
    NEXT_ATTEMPT_AT("next_attempt_at"),
    LAST_ERROR("last_error"),
    CREATED_AT("created_at"),
    SENT_AT("sent_at"),
    DELIVERED_AT("delivered_at");

    private final String column;
}
