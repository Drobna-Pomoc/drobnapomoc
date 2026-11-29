package com.drobnapomoc.drobnapomoc.notification.application.port.out;

import java.time.Instant;

/** Issues the links put into messages; each method returns the raw token. */
public interface NotificationAccessLinkPort {

    String issueTracking(long serviceRequestId, Instant expiresAt);

    String issueReviewOffers(long serviceRequestId, Instant expiresAt);

    String issueConfirmWork(long serviceRequestId, long assignmentId, Instant expiresAt);

    String issueConfirmQuality(long serviceRequestId, long assignmentId, Instant expiresAt);

    boolean hasActiveReviewOffers(long serviceRequestId);
}
