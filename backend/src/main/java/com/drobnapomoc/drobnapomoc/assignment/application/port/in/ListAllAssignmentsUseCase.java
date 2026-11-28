package com.drobnapomoc.drobnapomoc.assignment.application.port.in;

import com.drobnapomoc.drobnapomoc.assignment.domain.Assignment;
import com.drobnapomoc.drobnapomoc.assignment.domain.AssignmentStatus;
import org.jspecify.annotations.Nullable;

import java.util.List;

public interface ListAllAssignmentsUseCase {

    List<Assignment> listAll(@Nullable AssignmentStatus status);
}
