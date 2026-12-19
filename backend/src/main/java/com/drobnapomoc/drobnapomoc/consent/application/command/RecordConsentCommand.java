package com.drobnapomoc.drobnapomoc.consent.application.command;

import com.drobnapomoc.drobnapomoc.consent.domain.ConsentSource;
import com.drobnapomoc.drobnapomoc.consent.domain.ConsentType;
import org.jspecify.annotations.Nullable;

import java.time.Instant;
import java.util.Objects;

public record RecordConsentCommand(
        ConsentType type,
        ConsentSource source,
        @Nullable Long accountId,
        @Nullable Long clientId,
        @Nullable Long recordedBy,
        @Nullable Instant givenAt
) {

    public RecordConsentCommand {
        Objects.requireNonNull(type, "Type cannot be null");
        Objects.requireNonNull(source, "Source cannot be null");
    }
}
