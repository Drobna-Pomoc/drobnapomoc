package com.drobnapomoc.drobnapomoc.notification.application.service;

import com.drobnapomoc.drobnapomoc.notification.application.NotificationProperties;
import com.drobnapomoc.drobnapomoc.notification.application.port.in.NotifyAssignmentCreatedUseCase;
import com.drobnapomoc.drobnapomoc.notification.application.port.in.NotifyComplaintUpdateUseCase;
import com.drobnapomoc.drobnapomoc.notification.application.port.in.NotifyOfferSubmittedUseCase;
import com.drobnapomoc.drobnapomoc.notification.application.port.in.NotifyServiceRequestCreatedUseCase;
import com.drobnapomoc.drobnapomoc.notification.application.port.in.NotifyWorkConfirmedUseCase;
import com.drobnapomoc.drobnapomoc.notification.application.port.in.NotifyWorkFinishedUseCase;
import com.drobnapomoc.drobnapomoc.notification.application.port.out.NotificationAccessLinkPort;
import com.drobnapomoc.drobnapomoc.notification.application.port.out.NotificationRecipientsPort;
import com.drobnapomoc.drobnapomoc.notification.application.port.out.SmsMessageRepository;
import com.drobnapomoc.drobnapomoc.notification.domain.NewSmsMessage;
import com.drobnapomoc.drobnapomoc.notification.domain.SmsKind;
import com.drobnapomoc.drobnapomoc.notification.domain.SmsTemplates;
import com.drobnapomoc.drobnapomoc.notification.domain.event.SmsQueuedEvent;
import lombok.RequiredArgsConstructor;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;

/**
 * Stores the message (and its link) in the transaction of the business change that triggered it, so a rollback
 * takes the message with it; sending happens after commit ({@link SmsQueuedEvent}).
 */
@Service
@RequiredArgsConstructor
class NotificationService implements
        NotifyServiceRequestCreatedUseCase,
        NotifyOfferSubmittedUseCase,
        NotifyAssignmentCreatedUseCase,
        NotifyWorkFinishedUseCase,
        NotifyWorkConfirmedUseCase,
        NotifyComplaintUpdateUseCase {

    static final Duration TRACKING_LINK_VALIDITY = Duration.ofDays(90);
    static final Duration CONFIRMATION_LINK_VALIDITY = Duration.ofDays(14);

    private final NotificationRecipientsPort recipientsPort;
    private final NotificationAccessLinkPort accessLinkPort;
    private final SmsMessageRepository repository;
    private final ApplicationEventPublisher eventPublisher;
    private final NotificationProperties properties;
    private final Clock clock;

    @Override
    @Transactional
    public void notifyServiceRequestCreated(final long serviceRequestId) {
        final var recipients = recipientsPort.find(serviceRequestId);
        if (!recipients.caregiverNotified()) {
            return;
        }
        final var token = accessLinkPort.issueTracking(serviceRequestId, clock.instant().plus(TRACKING_LINK_VALIDITY));
        queue(SmsKind.TRACKING_LINK, recipients.notifyPhone(), SmsTemplates.tracking(link(token)), serviceRequestId);
    }

    @Override
    @Transactional
    public void notifyOfferSubmitted(final long serviceRequestId) {
        if (accessLinkPort.hasActiveReviewOffers(serviceRequestId)) {
            return;
        }
        final var recipients = recipientsPort.find(serviceRequestId);
        final var token = accessLinkPort.issueReviewOffers(serviceRequestId, recipients.requestExpiresAt());
        queue(SmsKind.OFFERS_LINK, recipients.notifyPhone(), SmsTemplates.offers(link(token)), serviceRequestId);
    }

    @Override
    @Transactional
    public void notifyAssignmentCreated(
            final long serviceRequestId,
            final String contractorFirstName,
            final Instant scheduledStart,
            final String visitCode
    ) {
        final var recipients = recipientsPort.find(serviceRequestId);
        queue(SmsKind.VISIT_CODE, recipients.clientPhone(),
                SmsTemplates.visitCode(contractorFirstName, scheduledStart, visitCode), serviceRequestId);
    }

    @Override
    @Transactional
    public void notifyWorkFinished(final long serviceRequestId, final long assignmentId) {
        final var recipients = recipientsPort.find(serviceRequestId);
        final var token = accessLinkPort.issueConfirmWork(
                serviceRequestId, assignmentId, clock.instant().plus(CONFIRMATION_LINK_VALIDITY));
        queue(SmsKind.WORK_CONFIRMATION_LINK, recipients.notifyPhone(),
                SmsTemplates.workConfirmation(link(token)), serviceRequestId);
    }

    @Override
    @Transactional
    public void notifyWorkConfirmed(final long serviceRequestId, final long assignmentId, final boolean workDone) {
        if (!workDone) {
            return;
        }
        final var recipients = recipientsPort.find(serviceRequestId);
        final var token = accessLinkPort.issueConfirmQuality(
                serviceRequestId, assignmentId, clock.instant().plus(CONFIRMATION_LINK_VALIDITY));
        queue(SmsKind.QUALITY_CONFIRMATION_LINK, recipients.notifyPhone(),
                SmsTemplates.qualityConfirmation(link(token)), serviceRequestId);
    }

    @Override
    @Transactional
    public void notifyComplaintReviewStarted(final long serviceRequestId) {
        final var recipients = recipientsPort.find(serviceRequestId);
        queue(SmsKind.COMPLAINT_UPDATE, recipients.notifyPhone(), SmsTemplates.complaintReviewStarted(),
                serviceRequestId);
    }

    @Override
    @Transactional
    public void notifyComplaintClosed(final long serviceRequestId, final boolean upheld) {
        final var recipients = recipientsPort.find(serviceRequestId);
        queue(SmsKind.COMPLAINT_UPDATE, recipients.notifyPhone(), SmsTemplates.complaintClosed(upheld),
                serviceRequestId);
    }

    private void queue(final SmsKind kind, final String phone, final String body, final long serviceRequestId) {
        final var id = repository.create(new NewSmsMessage(kind, phone, body, serviceRequestId));
        eventPublisher.publishEvent(new SmsQueuedEvent(id));
    }

    private String link(final String token) {
        return SmsTemplates.link(properties.linkBaseUrl(), token);
    }
}
