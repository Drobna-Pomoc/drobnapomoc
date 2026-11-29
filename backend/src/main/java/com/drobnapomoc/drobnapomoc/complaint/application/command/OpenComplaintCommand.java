package com.drobnapomoc.drobnapomoc.complaint.application.command;

import java.time.Instant;
import java.util.Objects;

public record OpenComplaintCommand(
        long assignmentId,
        long openedBy,
        String description,
        Instant openedAt
) {

    public OpenComplaintCommand {
        Objects.requireNonNull(description, "Description cannot be null");
        Objects.requireNonNull(openedAt, "OpenedAt cannot be null");
    }
}
