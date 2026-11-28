package com.drobnapomoc.drobnapomoc.assignment.application.port.out;

import java.time.Instant;

/**
 * Service request status changes caused by the assignment; each returns {@code false} when the request is not in the
 * expected status.
 */
public interface AssignmentServiceRequestPort {

    boolean markInProgress(long serviceRequestId, Instant now);

    boolean markWorkConfirmed(long serviceRequestId, Instant now);

    boolean markUnderReview(long serviceRequestId, Instant now);

    boolean markCompleted(long serviceRequestId, Instant now);

    boolean markDisputed(long serviceRequestId, Instant now);

    boolean reopen(long serviceRequestId, Instant now);
}
