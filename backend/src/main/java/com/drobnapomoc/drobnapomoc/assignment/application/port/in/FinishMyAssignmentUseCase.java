package com.drobnapomoc.drobnapomoc.assignment.application.port.in;

import com.drobnapomoc.drobnapomoc.assignment.domain.Assignment;

public interface FinishMyAssignmentUseCase {

    Assignment finish(long accountId, long assignmentId);
}
