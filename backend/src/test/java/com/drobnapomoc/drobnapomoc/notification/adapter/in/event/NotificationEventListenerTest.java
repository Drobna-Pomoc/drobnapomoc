package com.drobnapomoc.drobnapomoc.notification.adapter.in.event;

import com.drobnapomoc.drobnapomoc.assignment.domain.event.AssignmentCreatedEvent;
import com.drobnapomoc.drobnapomoc.caregiver.domain.event.CaregiverLinkRequestedEvent;
import com.drobnapomoc.drobnapomoc.complaint.domain.ComplaintDecision;
import com.drobnapomoc.drobnapomoc.complaint.domain.event.ComplaintClosedEvent;
import com.drobnapomoc.drobnapomoc.notification.application.port.in.NotifyAssignmentCreatedUseCase;
import com.drobnapomoc.drobnapomoc.notification.application.port.in.NotifyCaregiverLinkRequestedUseCase;
import com.drobnapomoc.drobnapomoc.notification.application.port.in.NotifyComplaintUpdateUseCase;
import com.drobnapomoc.drobnapomoc.notification.application.port.in.NotifyOfferSubmittedUseCase;
import com.drobnapomoc.drobnapomoc.notification.application.port.in.NotifyServiceRequestCreatedUseCase;
import com.drobnapomoc.drobnapomoc.notification.application.port.in.NotifyWorkConfirmedUseCase;
import com.drobnapomoc.drobnapomoc.notification.application.port.in.NotifyWorkFinishedUseCase;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Instant;

import static org.mockito.BDDMockito.then;

@ExtendWith(MockitoExtension.class)
class NotificationEventListenerTest {

    @Mock
    private NotifyServiceRequestCreatedUseCase serviceRequestCreated;

    @Mock
    private NotifyOfferSubmittedUseCase offerSubmitted;

    @Mock
    private NotifyAssignmentCreatedUseCase assignmentCreated;

    @Mock
    private NotifyWorkFinishedUseCase workFinished;

    @Mock
    private NotifyWorkConfirmedUseCase workConfirmed;

    @Mock
    private NotifyComplaintUpdateUseCase complaintUpdate;

    @Mock
    private NotifyCaregiverLinkRequestedUseCase caregiverLinkRequested;

    @InjectMocks
    private NotificationEventListener listener;

    @Test
    void testOnAssignmentCreated_givenEvent_shouldNotifyWithVisitDetails() {
        // given
        final var scheduledStart = Instant.parse("2026-12-02T09:00:00Z");

        // when
        listener.onAssignmentCreated(new AssignmentCreatedEvent(256L, 1024L, "0427", scheduledStart, "Czesław"));

        // then
        then(assignmentCreated).should().notifyAssignmentCreated(1024L, "Czesław", scheduledStart, "0427");
    }

    @Test
    void testOnComplaintClosed_givenRejected_shouldNotifyNotUpheld() {
        // when
        listener.onComplaintClosed(new ComplaintClosedEvent(5L, 1024L, ComplaintDecision.REJECTED));

        // then
        then(complaintUpdate).should().notifyComplaintClosed(1024L, false);
    }

    @Test
    void testOnCaregiverLinkRequested_givenEvent_shouldNotifySenior() {
        // when
        listener.onCaregiverLinkRequested(new CaregiverLinkRequestedEvent(
                42L, 15L, 2L, "+48600987654", "Barbara Opiekun", Instant.parse("2026-12-01T12:00:00Z")));

        // then
        then(caregiverLinkRequested).should().notifyCaregiverLinkRequested(42L, "+48600987654", "Barbara Opiekun");
    }
}
