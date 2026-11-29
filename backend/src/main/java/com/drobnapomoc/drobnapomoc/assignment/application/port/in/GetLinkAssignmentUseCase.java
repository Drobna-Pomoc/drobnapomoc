package com.drobnapomoc.drobnapomoc.assignment.application.port.in;

import com.drobnapomoc.drobnapomoc.assignment.domain.Assignment;

public interface GetLinkAssignmentUseCase {

    Assignment getForLink(String token);
}
