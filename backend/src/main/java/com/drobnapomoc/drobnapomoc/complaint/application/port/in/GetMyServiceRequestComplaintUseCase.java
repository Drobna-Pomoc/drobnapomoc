package com.drobnapomoc.drobnapomoc.complaint.application.port.in;

import com.drobnapomoc.drobnapomoc.complaint.domain.Complaint;

public interface GetMyServiceRequestComplaintUseCase {

    Complaint getForMyServiceRequest(long accountId, long serviceRequestId);
}
