package com.drobnapomoc.drobnapomoc.assignment.application.port.in;

import com.drobnapomoc.drobnapomoc.assignment.domain.Assignment;
import org.jspecify.annotations.Nullable;

public interface AdminConfirmQualityUseCase {

    Assignment adminConfirmQuality(
            long accountId,
            long assignmentId,
            boolean qualityOk,
            @Nullable String complaintDescription
    );
}
