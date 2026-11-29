package com.drobnapomoc.drobnapomoc.complaint.application.port.in;

import com.drobnapomoc.drobnapomoc.complaint.application.command.OpenComplaintCommand;
import com.drobnapomoc.drobnapomoc.complaint.domain.Complaint;

public interface OpenComplaintUseCase {

    Complaint open(OpenComplaintCommand command);
}
