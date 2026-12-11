package com.drobnapomoc.drobnapomoc.complaint.adapter.out.assignment;

import com.drobnapomoc.drobnapomoc.assignment.application.port.in.ResolveDisputedAssignmentUseCase;
import com.drobnapomoc.drobnapomoc.complaint.application.port.out.ComplaintAssignmentPort;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.time.Instant;

@Component
@RequiredArgsConstructor
class ComplaintAssignmentAdapter implements ComplaintAssignmentPort {

    private final ResolveDisputedAssignmentUseCase resolveDisputedAssignment;

    @Override
    public void resolveDispute(
            final long assignmentId,
            final long serviceRequestId,
            final boolean upheld,
            final Instant now
    ) {
        resolveDisputedAssignment.resolveDispute(assignmentId, serviceRequestId, upheld, now);
    }
}
