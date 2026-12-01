package com.drobnapomoc.drobnapomoc.notification.application.service;

import com.drobnapomoc.drobnapomoc.notification.application.NotificationProperties;
import com.drobnapomoc.drobnapomoc.notification.application.port.out.NotificationAccessLinkPort;
import com.drobnapomoc.drobnapomoc.notification.application.port.out.NotificationRecipients;
import com.drobnapomoc.drobnapomoc.notification.application.port.out.NotificationRecipientsPort;
import com.drobnapomoc.drobnapomoc.notification.application.port.out.SmsMessageRepository;
import com.drobnapomoc.drobnapomoc.notification.domain.NewSmsMessage;
import com.drobnapomoc.drobnapomoc.notification.domain.SmsKind;
import com.drobnapomoc.drobnapomoc.notification.domain.SmsTemplates;
import com.drobnapomoc.drobnapomoc.notification.domain.event.SmsQueuedEvent;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.context.ApplicationEventPublisher;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;

import static org.mockito.BDDMockito.given;
import static org.mockito.BDDMockito.then;

@ExtendWith(MockitoExtension.class)
class NotificationServiceTest {

    private static final Instant NOW = Instant.parse("2026-12-01T12:00:00Z");
    private static final Instant REQUEST_EXPIRES_AT = Instant.parse("2026-12-14T12:00:00Z");
    private static final String BASE_URL = "http://localhost:5173";
    private static final String TOKEN = "q3Zt0bH8xg4E1hY2m9vKpLwR5sNcJdTfUaQeXiOyB7k";
    private static final String LINK = BASE_URL + "/l/" + TOKEN;
    private static final String CLIENT_PHONE = "+48600123456";
    private static final String CAREGIVER_PHONE = "+48600000001";
    private static final long REQUEST_ID = 1024L;
    private static final long ASSIGNMENT_ID = 256L;
    private static final long SMS_ID = 9L;
    private static final NotificationRecipients FOR_CAREGIVER =
            new NotificationRecipients(CAREGIVER_PHONE, CLIENT_PHONE, true, REQUEST_EXPIRES_AT);
    private static final NotificationRecipients FOR_CLIENT =
            new NotificationRecipients(CLIENT_PHONE, CLIENT_PHONE, false, REQUEST_EXPIRES_AT);

    @Mock
    private NotificationRecipientsPort recipientsPort;

    @Mock
    private NotificationAccessLinkPort accessLinkPort;

    @Mock
    private SmsMessageRepository repository;

    @Mock
    private ApplicationEventPublisher eventPublisher;

    private NotificationService service;

    @BeforeEach
    void setUp() {
        service = new NotificationService(
                recipientsPort,
                accessLinkPort,
                repository,
                eventPublisher,
                new NotificationProperties(BASE_URL),
                Clock.fixed(NOW, ZoneOffset.UTC)
        );
    }

    @Test
    void testNotifyServiceRequestCreated_givenCaregiverTarget_shouldQueueTrackingLinkValidFor90Days() {
        // given
        given(recipientsPort.find(REQUEST_ID)).willReturn(FOR_CAREGIVER);
        given(accessLinkPort.issueTracking(REQUEST_ID, NOW.plus(Duration.ofDays(90)))).willReturn(TOKEN);
        givenStored(SmsKind.TRACKING_LINK, CAREGIVER_PHONE, SmsTemplates.tracking(LINK));

        // when
        service.notifyServiceRequestCreated(REQUEST_ID);

        // then
        then(eventPublisher).should().publishEvent(new SmsQueuedEvent(SMS_ID));
    }

    @Test
    void testNotifyServiceRequestCreated_givenClientTarget_shouldSendNothing() {
        // given
        given(recipientsPort.find(REQUEST_ID)).willReturn(FOR_CLIENT);

        // when
        service.notifyServiceRequestCreated(REQUEST_ID);

        // then
        then(repository).shouldHaveNoInteractions();
        then(accessLinkPort).shouldHaveNoInteractions();
    }

    @Test
    void testNotifyOfferSubmitted_givenFirstOffer_shouldQueueOffersLinkValidUntilRequestExpires() {
        // given
        given(accessLinkPort.hasActiveReviewOffers(REQUEST_ID)).willReturn(false);
        given(recipientsPort.find(REQUEST_ID)).willReturn(FOR_CAREGIVER);
        given(accessLinkPort.issueReviewOffers(REQUEST_ID, REQUEST_EXPIRES_AT)).willReturn(TOKEN);
        givenStored(SmsKind.OFFERS_LINK, CAREGIVER_PHONE, SmsTemplates.offers(LINK));

        // when
        service.notifyOfferSubmitted(REQUEST_ID);

        // then
        then(eventPublisher).should().publishEvent(new SmsQueuedEvent(SMS_ID));
    }

    @Test
    void testNotifyOfferSubmitted_givenActiveReviewLink_shouldSendNothing() {
        // given
        given(accessLinkPort.hasActiveReviewOffers(REQUEST_ID)).willReturn(true);

        // when
        service.notifyOfferSubmitted(REQUEST_ID);

        // then
        then(repository).shouldHaveNoInteractions();
        then(eventPublisher).shouldHaveNoInteractions();
    }

    @Test
    void testNotifyAssignmentCreated_givenCaregiverTarget_shouldSendVisitCodeToClient() {
        // given
        final var scheduledStart = Instant.parse("2026-12-02T09:00:00Z");
        given(recipientsPort.find(REQUEST_ID)).willReturn(FOR_CAREGIVER);
        givenStored(SmsKind.VISIT_CODE, CLIENT_PHONE, SmsTemplates.visitCode("Czesław", scheduledStart, "0427"));

        // when
        service.notifyAssignmentCreated(REQUEST_ID, "Czesław", scheduledStart, "0427");

        // then
        then(eventPublisher).should().publishEvent(new SmsQueuedEvent(SMS_ID));
        then(accessLinkPort).shouldHaveNoInteractions();
    }

    @Test
    void testNotifyWorkFinished_givenAssignment_shouldQueueWorkLinkValidFor14Days() {
        // given
        given(recipientsPort.find(REQUEST_ID)).willReturn(FOR_CLIENT);
        given(accessLinkPort.issueConfirmWork(REQUEST_ID, ASSIGNMENT_ID, NOW.plus(Duration.ofDays(14))))
                .willReturn(TOKEN);
        givenStored(SmsKind.WORK_CONFIRMATION_LINK, CLIENT_PHONE, SmsTemplates.workConfirmation(LINK));

        // when
        service.notifyWorkFinished(REQUEST_ID, ASSIGNMENT_ID);

        // then
        then(eventPublisher).should().publishEvent(new SmsQueuedEvent(SMS_ID));
    }

    @Test
    void testNotifyWorkConfirmed_givenWorkDone_shouldQueueQualityLinkValidFor14Days() {
        // given
        given(recipientsPort.find(REQUEST_ID)).willReturn(FOR_CAREGIVER);
        given(accessLinkPort.issueConfirmQuality(REQUEST_ID, ASSIGNMENT_ID, NOW.plus(Duration.ofDays(14))))
                .willReturn(TOKEN);
        givenStored(SmsKind.QUALITY_CONFIRMATION_LINK, CAREGIVER_PHONE, SmsTemplates.qualityConfirmation(LINK));

        // when
        service.notifyWorkConfirmed(REQUEST_ID, ASSIGNMENT_ID, true);

        // then
        then(eventPublisher).should().publishEvent(new SmsQueuedEvent(SMS_ID));
    }

    @Test
    void testNotifyWorkConfirmed_givenWorkNotDone_shouldSendNothing() {
        // when
        service.notifyWorkConfirmed(REQUEST_ID, ASSIGNMENT_ID, false);

        // then
        then(repository).shouldHaveNoInteractions();
        then(accessLinkPort).shouldHaveNoInteractions();
    }

    @Test
    void testNotifyComplaintClosed_givenUpheld_shouldQueueComplaintUpdate() {
        // given
        given(recipientsPort.find(REQUEST_ID)).willReturn(FOR_CLIENT);
        givenStored(SmsKind.COMPLAINT_UPDATE, CLIENT_PHONE, SmsTemplates.complaintClosed(true));

        // when
        service.notifyComplaintClosed(REQUEST_ID, true);

        // then
        then(eventPublisher).should().publishEvent(new SmsQueuedEvent(SMS_ID));
    }

    @Test
    void testNotifyComplaintReviewStarted_givenRequest_shouldQueueComplaintUpdate() {
        // given
        given(recipientsPort.find(REQUEST_ID)).willReturn(FOR_CLIENT);
        givenStored(SmsKind.COMPLAINT_UPDATE, CLIENT_PHONE, SmsTemplates.complaintReviewStarted());

        // when
        service.notifyComplaintReviewStarted(REQUEST_ID);

        // then
        then(eventPublisher).should().publishEvent(new SmsQueuedEvent(SMS_ID));
    }

    @Test
    void testNotifyCaregiverLinkRequested_givenInvitation_shouldQueueConsentLinkValidFor7Days() {
        // given
        given(accessLinkPort.issueConfirmCaregiver(42L, NOW.plus(Duration.ofDays(7)))).willReturn(TOKEN);
        given(repository.create(NewSmsMessage.forCaregiverLink(
                SmsKind.CAREGIVER_CONSENT_LINK,
                CLIENT_PHONE,
                SmsTemplates.caregiverConsent("Barbara Opiekun", LINK),
                42L
        ))).willReturn(SMS_ID);

        // when
        service.notifyCaregiverLinkRequested(42L, CLIENT_PHONE, "Barbara Opiekun");

        // then
        then(eventPublisher).should().publishEvent(new SmsQueuedEvent(SMS_ID));
    }

    private void givenStored(final SmsKind kind, final String phone, final String body) {
        given(repository.create(NewSmsMessage.forRequest(kind, phone, body, REQUEST_ID))).willReturn(SMS_ID);
    }
}
