package com.drobnapomoc.drobnapomoc.assignment.adapter.out.servicerequest;

import com.drobnapomoc.drobnapomoc.assignment.application.port.out.AssignmentServiceRequestPort;
import com.drobnapomoc.drobnapomoc.servicerequest.application.port.in.ServiceRequestForAssignmentUseCase;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.time.Instant;

@Component
@RequiredArgsConstructor
class AssignmentServiceRequestAdapter implements AssignmentServiceRequestPort {

    private final ServiceRequestForAssignmentUseCase serviceRequestForAssignment;

    @Override
    public boolean markInProgress(final long serviceRequestId, final Instant now) {
        return serviceRequestForAssignment.markInProgress(serviceRequestId, now);
    }

    @Override
    public boolean markWorkConfirmed(final long serviceRequestId, final Instant now) {
        return serviceRequestForAssignment.markWorkConfirmed(serviceRequestId, now);
    }

    @Override
    public boolean markUnderReview(final long serviceRequestId, final Instant now) {
        return serviceRequestForAssignment.markUnderReview(serviceRequestId, now);
    }

    @Override
    public boolean markCompleted(final long serviceRequestId, final Instant now) {
        return serviceRequestForAssignment.markCompleted(serviceRequestId, now);
    }

    @Override
    public boolean markDisputed(final long serviceRequestId, final Instant now) {
        return serviceRequestForAssignment.markDisputed(serviceRequestId, now);
    }

    @Override
    public boolean resolveDispute(final long serviceRequestId, final boolean upheld, final Instant now) {
        return serviceRequestForAssignment.resolveDispute(serviceRequestId, upheld, now);
    }

    @Override
    public boolean reopen(final long serviceRequestId, final Instant now) {
        return serviceRequestForAssignment.reopen(serviceRequestId, now);
    }
}
