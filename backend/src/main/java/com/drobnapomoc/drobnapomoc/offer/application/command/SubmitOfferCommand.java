package com.drobnapomoc.drobnapomoc.offer.application.command;

import org.jspecify.annotations.Nullable;

import java.time.Instant;
import java.util.Objects;

public record SubmitOfferCommand(
        long serviceRequestId,
        long priceMinor,
        Instant proposedStart,
        @Nullable Integer estimatedDurationMinutes,
        @Nullable String message
) {

    public SubmitOfferCommand {
        Objects.requireNonNull(proposedStart, "ProposedStart cannot be null");
    }
}
