package com.drobnapomoc.drobnapomoc.caregiver.domain.event;

import java.time.Instant;
import java.util.Objects;

/**
 * Published synchronously when a caregiver creates a {@code PENDING} link to a client.
 * Future {@code access_token} and {@code sms} modules listen to this event to issue an SMS consent link.
 */
public record CaregiverLinkRequestedEvent(
        long linkId,
        long clientId,
        long caregiverId,
        String clientPhone,
        String caregiverFullName,
        Instant requestedAt
) {

    public CaregiverLinkRequestedEvent {
        Objects.requireNonNull(clientPhone, "ClientPhone cannot be null");
        Objects.requireNonNull(caregiverFullName, "CaregiverFullName cannot be null");
        Objects.requireNonNull(requestedAt, "RequestedAt cannot be null");
    }
}
