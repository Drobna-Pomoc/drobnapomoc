package com.drobnapomoc.drobnapomoc.servicerequest.application.port.in;

import java.time.Instant;

/**
 * Status changes of a service request driven by its assignment. Every method is a conditional update and returns
 * {@code false} when the request is not in a status the transition starts from.
 */
public interface ServiceRequestForAssignmentUseCase {

    /** {@code ACCEPTED -> IN_PROGRESS}. */
    boolean markInProgress(long serviceRequestId, Instant now);

    /** {@code ACCEPTED | IN_PROGRESS -> WORK_CONFIRMED}. */
    boolean markWorkConfirmed(long serviceRequestId, Instant now);

    /** {@code ACCEPTED | IN_PROGRESS -> UNDER_REVIEW}. */
    boolean markUnderReview(long serviceRequestId, Instant now);

    /** {@code WORK_CONFIRMED -> COMPLETED}. */
    boolean markCompleted(long serviceRequestId, Instant now);

    /** {@code WORK_CONFIRMED -> DISPUTED}. */
    boolean markDisputed(long serviceRequestId, Instant now);

    /**
     * {@code ACCEPTED | IN_PROGRESS | UNDER_REVIEW -> PRICED} (request with an estimate) or {@code NEW}; an already
     * expired request is extended by the configured expiry from {@code now}.
     */
    boolean reopen(long serviceRequestId, Instant now);
}
