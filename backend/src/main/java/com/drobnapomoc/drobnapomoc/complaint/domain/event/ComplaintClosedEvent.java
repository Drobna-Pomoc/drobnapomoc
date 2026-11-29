package com.drobnapomoc.drobnapomoc.complaint.domain.event;

import com.drobnapomoc.drobnapomoc.complaint.domain.ComplaintDecision;

import java.util.Objects;

/** Published synchronously when a complaint is closed with a decision. */
public record ComplaintClosedEvent(long complaintId, long serviceRequestId, ComplaintDecision decision) {

    public ComplaintClosedEvent {
        Objects.requireNonNull(decision, "Decision cannot be null");
    }
}
