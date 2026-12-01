package com.drobnapomoc.drobnapomoc.complaint.application.command;

import org.jspecify.annotations.Nullable;

import java.time.Instant;
import java.util.Objects;

public record OpenComplaintCommand(
        long assignmentId,
        @Nullable Long openedBy,
        String description,
        Instant openedAt
) {

    public OpenComplaintCommand {
        Objects.requireNonNull(description, "Description cannot be null");
        Objects.requireNonNull(openedAt, "OpenedAt cannot be null");
    }
}
