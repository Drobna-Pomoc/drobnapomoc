package com.drobnapomoc.drobnapomoc.servicerequest.domain;

import org.jspecify.annotations.Nullable;

import java.time.Instant;
import java.util.Objects;

public record ServiceRequestRecipients(
        long serviceRequestId,
        NotifyTarget notifyTarget,
        String clientPhone,
        @Nullable String creatorPhone,
        Instant expiresAt
) {

    public ServiceRequestRecipients {
        Objects.requireNonNull(notifyTarget, "NotifyTarget cannot be null");
        Objects.requireNonNull(clientPhone, "ClientPhone cannot be null");
        Objects.requireNonNull(expiresAt, "ExpiresAt cannot be null");
    }

    public String notifyPhone() {
        if (notifyTarget == NotifyTarget.CAREGIVER && creatorPhone != null) {
            return creatorPhone;
        }
        return clientPhone;
    }
}
