package com.drobnapomoc.drobnapomoc.complaint.domain.event;

public record ComplaintReviewStartedEvent(long complaintId, long serviceRequestId) {
}
