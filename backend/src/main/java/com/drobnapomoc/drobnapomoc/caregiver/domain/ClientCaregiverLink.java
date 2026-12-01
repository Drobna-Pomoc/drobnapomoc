package com.drobnapomoc.drobnapomoc.caregiver.domain;

import org.jspecify.annotations.Nullable;

import java.time.Instant;
import java.util.Objects;

public record ClientCaregiverLink(
        long id,
        long clientId,
        CaregiverLinkStatus status,
        CaregiverSummary caregiver,
        Instant createdAt,
        @Nullable Instant decidedAt,
        @Nullable Instant revokedAt
) {

    public ClientCaregiverLink {
        Objects.requireNonNull(status, "Status cannot be null");
        Objects.requireNonNull(caregiver, "Caregiver cannot be null");
        Objects.requireNonNull(createdAt, "CreatedAt cannot be null");
    }

    public boolean canAcceptOrReject() {
        return status == CaregiverLinkStatus.PENDING;
    }

    public boolean canRevoke() {
        return status == CaregiverLinkStatus.ACTIVE;
    }
}
