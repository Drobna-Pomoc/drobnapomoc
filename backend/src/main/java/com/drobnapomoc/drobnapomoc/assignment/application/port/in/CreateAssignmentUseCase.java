package com.drobnapomoc.drobnapomoc.assignment.application.port.in;

import com.drobnapomoc.drobnapomoc.assignment.application.command.CreateAssignmentCommand;
import com.drobnapomoc.drobnapomoc.assignment.domain.Assignment;

public interface CreateAssignmentUseCase {

    Assignment create(CreateAssignmentCommand command);
}
