package com.drobnapomoc.drobnapomoc.complaint.application.command;

import com.drobnapomoc.drobnapomoc.complaint.domain.ComplaintDecision;

import java.util.Objects;

public record CloseComplaintCommand(
        long complaintId,
        ComplaintDecision decision,
        String decisionNote
) {

    public CloseComplaintCommand {
        Objects.requireNonNull(decision, "Decision cannot be null");
        Objects.requireNonNull(decisionNote, "DecisionNote cannot be null");
    }
}
