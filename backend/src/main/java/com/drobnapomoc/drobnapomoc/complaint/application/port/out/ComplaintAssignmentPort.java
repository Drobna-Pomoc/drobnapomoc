package com.drobnapomoc.drobnapomoc.complaint.application.port.out;

import java.time.Instant;

public interface ComplaintAssignmentPort {

    void resolveDispute(long assignmentId, long serviceRequestId, boolean upheld, Instant now);
}
