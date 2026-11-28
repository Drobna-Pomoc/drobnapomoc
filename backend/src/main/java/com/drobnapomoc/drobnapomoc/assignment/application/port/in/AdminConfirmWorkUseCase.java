package com.drobnapomoc.drobnapomoc.assignment.application.port.in;

import com.drobnapomoc.drobnapomoc.assignment.domain.Assignment;

public interface AdminConfirmWorkUseCase {

    Assignment adminConfirmWork(long assignmentId, boolean workDone);
}
