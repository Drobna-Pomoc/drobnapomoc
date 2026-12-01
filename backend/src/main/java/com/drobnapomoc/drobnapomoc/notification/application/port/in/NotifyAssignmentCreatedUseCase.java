package com.drobnapomoc.drobnapomoc.notification.application.port.in;

import java.time.Instant;

public interface NotifyAssignmentCreatedUseCase {

    void notifyAssignmentCreated(long serviceRequestId, String contractorFirstName, Instant scheduledStart,
                                 String visitCode);
}
