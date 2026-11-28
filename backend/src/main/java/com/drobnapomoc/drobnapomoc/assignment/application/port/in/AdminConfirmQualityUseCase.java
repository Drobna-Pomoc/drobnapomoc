package com.drobnapomoc.drobnapomoc.assignment.application.port.in;

import com.drobnapomoc.drobnapomoc.assignment.domain.Assignment;

public interface AdminConfirmQualityUseCase {

    Assignment adminConfirmQuality(long assignmentId, boolean qualityOk);
}
