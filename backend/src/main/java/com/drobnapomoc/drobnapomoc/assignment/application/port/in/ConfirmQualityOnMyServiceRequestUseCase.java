package com.drobnapomoc.drobnapomoc.assignment.application.port.in;

import com.drobnapomoc.drobnapomoc.assignment.domain.Assignment;
import org.jspecify.annotations.Nullable;

public interface ConfirmQualityOnMyServiceRequestUseCase {

    Assignment confirmQualityOnMyServiceRequest(
            long serviceRequestId,
            boolean qualityOk,
            @Nullable String complaintDescription
    );
}
