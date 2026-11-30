package com.drobnapomoc.drobnapomoc.notification.domain;

import java.util.Objects;

public record QueuedSms(long id, String phone, String body) {

    public QueuedSms {
        Objects.requireNonNull(phone, "Phone cannot be null");
        Objects.requireNonNull(body, "Body cannot be null");
    }
}
