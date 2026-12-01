package com.drobnapomoc.drobnapomoc.caregiver.domain.event;

import java.time.Instant;
import java.util.Objects;

/**
 * Published synchronously when a caregiver creates a {@code PENDING} link to a client.
 * Consumed by the {@code notification} module to issue a {@code CONFIRM_CAREGIVER} access link and send an SMS.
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
