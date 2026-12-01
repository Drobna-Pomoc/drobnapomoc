package com.drobnapomoc.drobnapomoc.caregiver.domain;

import org.jspecify.annotations.Nullable;

import java.time.Instant;
import java.util.Objects;

public record CaregiverClientLink(
        long id,
        long clientId,
        CaregiverLinkStatus status,
        CaregiverClient client,
        Instant createdAt,
        @Nullable Instant decidedAt,
        @Nullable Instant revokedAt
) {

    public CaregiverClientLink {
        Objects.requireNonNull(status, "Status cannot be null");
        Objects.requireNonNull(client, "Client cannot be null");
        Objects.requireNonNull(createdAt, "CreatedAt cannot be null");
    }

    public boolean isPending() {
        return status == CaregiverLinkStatus.PENDING;
    }

    public boolean isActive() {
        return status == CaregiverLinkStatus.ACTIVE;
    }

    public boolean canUpdateClient() {
        return status == CaregiverLinkStatus.ACTIVE;
    }

    public boolean canRevoke() {
        return status == CaregiverLinkStatus.PENDING || status == CaregiverLinkStatus.ACTIVE;
    }
}
