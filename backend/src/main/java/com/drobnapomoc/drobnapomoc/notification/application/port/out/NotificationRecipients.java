package com.drobnapomoc.drobnapomoc.notification.application.port.out;

import java.time.Instant;
import java.util.Objects;

/**
 * @param notifyPhone        phone of the person who decides on the request (caregiver or client)
 * @param clientPhone        phone of the client, who opens the door
 * @param caregiverNotified  whether {@code notifyPhone} belongs to a caregiver
 * @param requestExpiresAt   when the request stops taking offers
 */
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
