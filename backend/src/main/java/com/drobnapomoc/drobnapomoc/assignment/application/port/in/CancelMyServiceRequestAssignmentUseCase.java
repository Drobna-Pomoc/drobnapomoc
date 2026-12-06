package com.drobnapomoc.drobnapomoc.assignment.application.port.in;

import com.drobnapomoc.drobnapomoc.assignment.domain.Assignment;

public interface CancelMyServiceRequestAssignmentUseCase {

    Assignment cancelForMyServiceRequest(long accountId, long serviceRequestId, String reason);
}
