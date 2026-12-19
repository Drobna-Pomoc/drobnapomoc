package com.drobnapomoc.drobnapomoc.consent.domain;

import org.jspecify.annotations.Nullable;

public record ConsentFilter(
        @Nullable Long accountId,
        @Nullable Long clientId,
        @Nullable ConsentType type,
        @Nullable ConsentSource source
) {
}
