package com.drobnapomoc.drobnapomoc.assignment.application.port.in;

import com.drobnapomoc.drobnapomoc.assignment.domain.Assignment;

public interface ConfirmQualityOnMyServiceRequestUseCase {

    Assignment confirmQualityOnMyServiceRequest(long serviceRequestId, boolean qualityOk);
}
