package com.drobnapomoc.drobnapomoc.assignment.application.port.in;

import com.drobnapomoc.drobnapomoc.assignment.domain.Assignment;

public interface GetMyAssignmentUseCase {

    Assignment getMine(long accountId, long assignmentId);
}
