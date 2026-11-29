package com.drobnapomoc.drobnapomoc.assignment.domain.event;

import java.time.Instant;
import java.util.Objects;

/** Published synchronously after an assignment (with its visit code) is stored. */
public record AssignmentCreatedEvent(
        long assignmentId,
        long serviceRequestId,
        String visitCode,
        Instant scheduledStart,
        String contractorFirstName
) {

    public AssignmentCreatedEvent {
        Objects.requireNonNull(visitCode, "VisitCode cannot be null");
        Objects.requireNonNull(scheduledStart, "ScheduledStart cannot be null");
        Objects.requireNonNull(contractorFirstName, "ContractorFirstName cannot be null");
    }
}
