package com.drobnapomoc.drobnapomoc.assignment.application.port.in;

import com.drobnapomoc.drobnapomoc.assignment.domain.Assignment;

public interface GetMyServiceRequestAssignmentUseCase {

    Assignment getForMyServiceRequest(long accountId, long serviceRequestId);
}
