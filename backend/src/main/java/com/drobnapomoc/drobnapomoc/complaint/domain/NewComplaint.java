package com.drobnapomoc.drobnapomoc.complaint.domain;

import org.jspecify.annotations.Nullable;

import java.time.Instant;
import java.util.Objects;

public record NewComplaint(
        long assignmentId,
        String description,
        @Nullable Long openedBy,
        Instant openedAt
) {

    public NewComplaint {
        Objects.requireNonNull(description, "Description cannot be null");
        Objects.requireNonNull(openedAt, "OpenedAt cannot be null");
    }
}
