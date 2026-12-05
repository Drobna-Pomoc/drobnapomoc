package com.drobnapomoc.drobnapomoc.assignment.application.port.in;

import com.drobnapomoc.drobnapomoc.assignment.domain.Assignment;

public interface ConfirmWorkOnMyServiceRequestUseCase {

    Assignment confirmWorkOnMyServiceRequest(long accountId, long serviceRequestId, boolean workDone);
}
