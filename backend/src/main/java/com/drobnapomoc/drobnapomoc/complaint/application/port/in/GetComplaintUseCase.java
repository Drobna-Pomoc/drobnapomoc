package com.drobnapomoc.drobnapomoc.complaint.application.port.in;

import com.drobnapomoc.drobnapomoc.complaint.domain.Complaint;

public interface GetComplaintUseCase {

    Complaint get(long complaintId);
}
