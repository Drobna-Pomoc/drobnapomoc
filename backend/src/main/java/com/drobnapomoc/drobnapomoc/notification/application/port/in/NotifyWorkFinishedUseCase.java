package com.drobnapomoc.drobnapomoc.notification.application.port.in;

public interface NotifyWorkFinishedUseCase {

    void notifyWorkFinished(long serviceRequestId, long assignmentId);
}
