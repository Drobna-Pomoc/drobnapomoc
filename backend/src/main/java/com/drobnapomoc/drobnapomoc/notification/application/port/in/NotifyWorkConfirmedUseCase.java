package com.drobnapomoc.drobnapomoc.notification.application.port.in;

public interface NotifyWorkConfirmedUseCase {

    void notifyWorkConfirmed(long serviceRequestId, long assignmentId, boolean workDone);
}
