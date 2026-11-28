package com.drobnapomoc.drobnapomoc.complaint.domain.exception;

public final class ComplaintNotFoundException extends RuntimeException {

    private ComplaintNotFoundException(final String message) {
        super(message);
    }

    public static ComplaintNotFoundException complaint(final long complaintId) {
        return new ComplaintNotFoundException("Complaint not found: " + complaintId);
    }

    public static ComplaintNotFoundException serviceRequest(final long serviceRequestId) {
        return new ComplaintNotFoundException("Complaint not found for service request: " + serviceRequestId);
    }

    public static ComplaintNotFoundException assignment(final long assignmentId) {
        return new ComplaintNotFoundException("Complaint not found for assignment: " + assignmentId);
    }
}
