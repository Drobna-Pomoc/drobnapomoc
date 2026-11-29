package com.drobnapomoc.drobnapomoc.notification.domain;

import java.util.Objects;

/** A stored message still waiting to be sent. */
public record QueuedSms(long id, String phone, String body) {

    public QueuedSms {
        Objects.requireNonNull(phone, "Phone cannot be null");
        Objects.requireNonNull(body, "Body cannot be null");
    }
}
