package com.drobnapomoc.drobnapomoc.notification.domain;

import java.util.Objects;

public record NewSmsMessage(SmsKind kind, String phone, String body, long serviceRequestId) {

    public NewSmsMessage {
        Objects.requireNonNull(kind, "Kind cannot be null");
        Objects.requireNonNull(phone, "Phone cannot be null");
        Objects.requireNonNull(body, "Body cannot be null");
    }
}
