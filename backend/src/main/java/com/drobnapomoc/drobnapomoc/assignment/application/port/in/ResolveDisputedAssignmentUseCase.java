package com.drobnapomoc.drobnapomoc.assignment.application.port.in;

import java.time.Instant;

public interface ResolveDisputedAssignmentUseCase {

    void resolveDispute(long assignmentId, long serviceRequestId, boolean upheld, Instant now);
}
