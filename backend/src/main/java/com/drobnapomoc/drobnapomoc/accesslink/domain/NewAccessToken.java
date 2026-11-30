package com.drobnapomoc.drobnapomoc.accesslink.domain;

import org.jspecify.annotations.Nullable;

import java.time.Instant;
import java.util.Objects;

public record NewAccessToken(
        String tokenHash,
        TokenPurpose purpose,
        @Nullable Long serviceRequestId,
        @Nullable Long assignmentId,
        @Nullable Long caregiverLinkId,
        Instant expiresAt,
        Instant createdAt
) {

    public NewAccessToken {
        Objects.requireNonNull(tokenHash, "TokenHash cannot be null");
        Objects.requireNonNull(purpose, "Purpose cannot be null");
        Objects.requireNonNull(expiresAt, "ExpiresAt cannot be null");
        Objects.requireNonNull(createdAt, "CreatedAt cannot be null");
    }
}
