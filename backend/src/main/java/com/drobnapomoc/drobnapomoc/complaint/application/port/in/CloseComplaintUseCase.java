package com.drobnapomoc.drobnapomoc.complaint.application.port.in;

import com.drobnapomoc.drobnapomoc.complaint.application.command.CloseComplaintCommand;
import com.drobnapomoc.drobnapomoc.complaint.domain.Complaint;

public interface CloseComplaintUseCase {

    Complaint close(long accountId, CloseComplaintCommand command);
}
