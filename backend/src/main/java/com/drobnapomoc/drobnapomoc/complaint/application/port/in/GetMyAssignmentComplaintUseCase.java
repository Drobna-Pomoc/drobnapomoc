package com.drobnapomoc.drobnapomoc.complaint.application.port.in;

import com.drobnapomoc.drobnapomoc.complaint.domain.Complaint;

public interface GetMyAssignmentComplaintUseCase {

    Complaint getForMyAssignment(long accountId, long assignmentId);
}
