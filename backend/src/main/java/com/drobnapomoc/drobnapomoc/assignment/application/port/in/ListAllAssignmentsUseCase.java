package com.drobnapomoc.drobnapomoc.assignment.application.port.in;

import com.drobnapomoc.drobnapomoc.assignment.domain.Assignment;
import com.drobnapomoc.drobnapomoc.assignment.domain.AssignmentStatus;
import com.drobnapomoc.drobnapomoc.shared.domain.pagination.Page;
import com.drobnapomoc.drobnapomoc.shared.domain.pagination.PageRequest;
import org.jspecify.annotations.Nullable;

public interface ListAllAssignmentsUseCase {

    Page<Assignment> listAll(@Nullable AssignmentStatus status, PageRequest page);
}
