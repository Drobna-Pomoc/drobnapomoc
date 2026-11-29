package com.drobnapomoc.drobnapomoc.assignment.application.port.in;

import com.drobnapomoc.drobnapomoc.assignment.domain.Assignment;

public interface ConfirmWorkThroughLinkUseCase {

    Assignment confirmWorkThroughLink(String token, boolean workDone);
}
