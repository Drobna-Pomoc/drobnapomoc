package com.drobnapomoc.drobnapomoc.assignment.domain.exception;

public class AssignmentNotFoundException extends RuntimeException {

    public AssignmentNotFoundException(final String message) {
        super(message);
    }

    public static AssignmentNotFoundException assignment(final long assignmentId) {
        return new AssignmentNotFoundException("Assignment not found: " + assignmentId);
    }

    public static AssignmentNotFoundException serviceRequest(final long serviceRequestId) {
        return new AssignmentNotFoundException("Active assignment not found for service request: " + serviceRequestId);
    }
}
