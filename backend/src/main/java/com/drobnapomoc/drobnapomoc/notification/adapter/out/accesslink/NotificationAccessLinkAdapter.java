package com.drobnapomoc.drobnapomoc.notification.adapter.out.accesslink;

import com.drobnapomoc.drobnapomoc.accesslink.application.port.in.FindActiveAccessLinkUseCase;
import com.drobnapomoc.drobnapomoc.accesslink.application.port.in.IssueAccessLinkUseCase;
import com.drobnapomoc.drobnapomoc.accesslink.domain.TokenPurpose;
import com.drobnapomoc.drobnapomoc.notification.application.port.out.NotificationAccessLinkPort;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.time.Instant;

@Component
@RequiredArgsConstructor
class NotificationAccessLinkAdapter implements NotificationAccessLinkPort {

    private final IssueAccessLinkUseCase issueAccessLink;
    private final FindActiveAccessLinkUseCase findActiveAccessLink;

    @Override
    public String issueTracking(final long serviceRequestId, final Instant expiresAt) {
        return issueAccessLink.issue(TokenPurpose.TRACK_REQUEST, serviceRequestId, null, expiresAt);
    }

    @Override
    public String issueReviewOffers(final long serviceRequestId, final Instant expiresAt) {
        return issueAccessLink.issue(TokenPurpose.REVIEW_OFFERS, serviceRequestId, null, expiresAt);
    }

    @Override
    public String issueConfirmWork(final long serviceRequestId, final long assignmentId, final Instant expiresAt) {
        return issueAccessLink.issue(TokenPurpose.CONFIRM_WORK, serviceRequestId, assignmentId, expiresAt);
    }

    @Override
    public String issueConfirmQuality(final long serviceRequestId, final long assignmentId, final Instant expiresAt) {
        return issueAccessLink.issue(TokenPurpose.CONFIRM_QUALITY, serviceRequestId, assignmentId, expiresAt);
    }

    @Override
    public String issueConfirmCaregiver(final long caregiverLinkId, final Instant expiresAt) {
        return issueAccessLink.issueForCaregiverLink(caregiverLinkId, expiresAt);
    }

    @Override
    public boolean hasActiveReviewOffers(final long serviceRequestId) {
        return findActiveAccessLink.hasActive(serviceRequestId, TokenPurpose.REVIEW_OFFERS);
    }
}
