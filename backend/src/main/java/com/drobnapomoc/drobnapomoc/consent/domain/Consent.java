package com.drobnapomoc.drobnapomoc.consent.domain;

import org.jspecify.annotations.Nullable;

import java.time.Instant;
import java.util.Objects;

public record Consent(
        long id,
        ConsentType type,
        ConsentSource source,
        @Nullable Long accountId,
        @Nullable Long clientId,
        @Nullable Long recordedBy,
        String policyVersion,
        Instant givenAt,
        @Nullable Instant withdrawnAt
) {

    public Consent {
        Objects.requireNonNull(type, "Type cannot be null");
        Objects.requireNonNull(source, "Source cannot be null");
        Objects.requireNonNull(policyVersion, "PolicyVersion cannot be null");
        Objects.requireNonNull(givenAt, "GivenAt cannot be null");
    }
}
