package com.drobnapomoc.drobnapomoc.complaint.application.port.in;

import com.drobnapomoc.drobnapomoc.complaint.domain.Complaint;

public interface StartComplaintReviewUseCase {

    Complaint startReview(long accountId, long complaintId);
}
