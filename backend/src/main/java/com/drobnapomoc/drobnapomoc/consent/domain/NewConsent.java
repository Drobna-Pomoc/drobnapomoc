package com.drobnapomoc.drobnapomoc.consent.domain;

import org.jspecify.annotations.Nullable;

import java.time.Instant;
import java.util.Objects;

public record NewConsent(
        ConsentType type,
        ConsentSource source,
        @Nullable Long accountId,
        @Nullable Long clientId,
        @Nullable Long recordedBy,
        String policyVersion,
        Instant givenAt
) {

    public NewConsent {
        Objects.requireNonNull(type, "Type cannot be null");
        Objects.requireNonNull(source, "Source cannot be null");
        Objects.requireNonNull(policyVersion, "PolicyVersion cannot be null");
        Objects.requireNonNull(givenAt, "GivenAt cannot be null");
        if (accountId == null && clientId == null) {
            throw new IllegalArgumentException("Consent must reference an account or a client");
        }
        if (source == ConsentSource.PHONE && recordedBy == null) {
            throw new IllegalArgumentException("Phone consent requires recordedBy");
        }
        if (policyVersion.isBlank()) {
            throw new IllegalArgumentException("PolicyVersion cannot be blank");
        }
    }
}
