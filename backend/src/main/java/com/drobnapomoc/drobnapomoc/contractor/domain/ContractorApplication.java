package com.drobnapomoc.drobnapomoc.contractor.domain;

import org.jspecify.annotations.Nullable;

import java.time.Instant;

public record ContractorApplication(
        long accountId,
        @Nullable String bio,
        @Nullable String applicationNote,
        Instant submittedAt
) {
}
