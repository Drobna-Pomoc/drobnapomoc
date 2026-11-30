package com.drobnapomoc.drobnapomoc.accesslink.domain;

import org.jspecify.annotations.Nullable;

import java.time.Instant;
import java.util.Objects;

public record AccessToken(
        long id,
        TokenPurpose purpose,
        @Nullable Long serviceRequestId,
        @Nullable Long assignmentId,
        @Nullable Long caregiverLinkId,
        Instant expiresAt,
        @Nullable Instant usedAt,
        @Nullable Instant revokedAt
) {

    public AccessToken {
        Objects.requireNonNull(purpose, "Purpose cannot be null");
        Objects.requireNonNull(expiresAt, "ExpiresAt cannot be null");
    }

    public boolean isUsable(final Instant now) {
        return usedAt == null && revokedAt == null && expiresAt.isAfter(now);
    }

    public AccessGrant toGrant() {
        return new AccessGrant(id, purpose, serviceRequestId, assignmentId, caregiverLinkId, expiresAt);
    }
}
