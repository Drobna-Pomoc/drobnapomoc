package com.drobnapomoc.drobnapomoc.accesslink.domain;

import org.jspecify.annotations.Nullable;

import java.time.Instant;
import java.util.Objects;

/** What a verified link allows: its purpose and the service request (and assignment) it belongs to. */
public record AccessGrant(
        long tokenId,
        TokenPurpose purpose,
        long serviceRequestId,
        @Nullable Long assignmentId,
        Instant expiresAt
) {

    public AccessGrant {
        Objects.requireNonNull(purpose, "Purpose cannot be null");
        Objects.requireNonNull(expiresAt, "ExpiresAt cannot be null");
    }
}
