package com.drobnapomoc.drobnapomoc.notification.application.port.in;

public interface NotifyComplaintUpdateUseCase {

    void notifyComplaintReviewStarted(long serviceRequestId);

    void notifyComplaintClosed(long serviceRequestId, boolean upheld);
}
