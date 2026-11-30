package com.drobnapomoc.drobnapomoc.notification.application.port.out;

import java.time.Instant;
import java.util.Objects;

public record NotificationRecipients(
        String notifyPhone,
        String clientPhone,
        boolean caregiverNotified,
        Instant requestExpiresAt
) {

    public NotificationRecipients {
        Objects.requireNonNull(notifyPhone, "NotifyPhone cannot be null");
        Objects.requireNonNull(clientPhone, "ClientPhone cannot be null");
        Objects.requireNonNull(requestExpiresAt, "RequestExpiresAt cannot be null");
    }
}
