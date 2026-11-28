package com.drobnapomoc.drobnapomoc.assignment.application.port.in;

import com.drobnapomoc.drobnapomoc.assignment.domain.Assignment;

import java.util.List;

public interface ListMyAssignmentsUseCase {

    List<Assignment> listMine();
}
