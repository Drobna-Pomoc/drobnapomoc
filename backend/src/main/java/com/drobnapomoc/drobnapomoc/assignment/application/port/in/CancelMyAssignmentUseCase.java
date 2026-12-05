package com.drobnapomoc.drobnapomoc.assignment.application.port.in;

import com.drobnapomoc.drobnapomoc.assignment.domain.Assignment;

public interface CancelMyAssignmentUseCase {

    Assignment cancelMine(long accountId, long assignmentId, String reason);
}
