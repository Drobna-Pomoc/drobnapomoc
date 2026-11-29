package com.drobnapomoc.drobnapomoc.complaint.domain.event;

/** Published synchronously when a consultant starts reviewing a complaint. */
public record ComplaintReviewStartedEvent(long complaintId, long serviceRequestId) {
}
