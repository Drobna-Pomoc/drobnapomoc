package com.drobnapomoc.drobnapomoc.servicerequest.application.port.in;

import java.time.Instant;

public interface ServiceRequestForAssignmentUseCase {

    boolean markInProgress(long serviceRequestId, Instant now);

    boolean markWorkConfirmed(long serviceRequestId, Instant now);

    boolean markUnderReview(long serviceRequestId, Instant now);

    boolean markCompleted(long serviceRequestId, Instant now);

    boolean markDisputed(long serviceRequestId, Instant now);

    boolean resolveDispute(long serviceRequestId, boolean upheld, Instant now);

    boolean reopen(long serviceRequestId, Instant now);
}
