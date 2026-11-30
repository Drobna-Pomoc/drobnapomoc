package com.drobnapomoc.drobnapomoc.notification.adapter.in.event;

import com.drobnapomoc.drobnapomoc.assignment.domain.event.AssignmentCreatedEvent;
import com.drobnapomoc.drobnapomoc.assignment.domain.event.WorkConfirmedEvent;
import com.drobnapomoc.drobnapomoc.assignment.domain.event.WorkFinishedEvent;
import com.drobnapomoc.drobnapomoc.caregiver.domain.event.CaregiverLinkRequestedEvent;
import com.drobnapomoc.drobnapomoc.complaint.domain.ComplaintDecision;
import com.drobnapomoc.drobnapomoc.complaint.domain.event.ComplaintClosedEvent;
import com.drobnapomoc.drobnapomoc.complaint.domain.event.ComplaintReviewStartedEvent;
import com.drobnapomoc.drobnapomoc.notification.application.port.in.NotifyAssignmentCreatedUseCase;
import com.drobnapomoc.drobnapomoc.notification.application.port.in.NotifyCaregiverLinkRequestedUseCase;
import com.drobnapomoc.drobnapomoc.notification.application.port.in.NotifyComplaintUpdateUseCase;
import com.drobnapomoc.drobnapomoc.notification.application.port.in.NotifyOfferSubmittedUseCase;
import com.drobnapomoc.drobnapomoc.notification.application.port.in.NotifyServiceRequestCreatedUseCase;
import com.drobnapomoc.drobnapomoc.notification.application.port.in.NotifyWorkConfirmedUseCase;
import com.drobnapomoc.drobnapomoc.notification.application.port.in.NotifyWorkFinishedUseCase;
import com.drobnapomoc.drobnapomoc.offer.domain.event.OfferSubmittedEvent;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.event.ServiceRequestCreatedEvent;
import lombok.RequiredArgsConstructor;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
class NotificationEventListener {

    private final NotifyServiceRequestCreatedUseCase serviceRequestCreated;
    private final NotifyOfferSubmittedUseCase offerSubmitted;
    private final NotifyAssignmentCreatedUseCase assignmentCreated;
    private final NotifyWorkFinishedUseCase workFinished;
    private final NotifyWorkConfirmedUseCase workConfirmed;
    private final NotifyComplaintUpdateUseCase complaintUpdate;
    private final NotifyCaregiverLinkRequestedUseCase caregiverLinkRequested;

    @EventListener
    void onServiceRequestCreated(final ServiceRequestCreatedEvent event) {
        serviceRequestCreated.notifyServiceRequestCreated(event.serviceRequestId());
    }

    @EventListener
    void onOfferSubmitted(final OfferSubmittedEvent event) {
        offerSubmitted.notifyOfferSubmitted(event.serviceRequestId());
    }

    @EventListener
    void onAssignmentCreated(final AssignmentCreatedEvent event) {
        assignmentCreated.notifyAssignmentCreated(
                event.serviceRequestId(), event.contractorFirstName(), event.scheduledStart(), event.visitCode());
    }

    @EventListener
    void onWorkFinished(final WorkFinishedEvent event) {
        workFinished.notifyWorkFinished(event.serviceRequestId(), event.assignmentId());
    }

    @EventListener
    void onWorkConfirmed(final WorkConfirmedEvent event) {
        workConfirmed.notifyWorkConfirmed(event.serviceRequestId(), event.assignmentId(), event.workDone());
    }

    @EventListener
    void onComplaintReviewStarted(final ComplaintReviewStartedEvent event) {
        complaintUpdate.notifyComplaintReviewStarted(event.serviceRequestId());
    }

    @EventListener
    void onComplaintClosed(final ComplaintClosedEvent event) {
        complaintUpdate.notifyComplaintClosed(event.serviceRequestId(), event.decision() == ComplaintDecision.UPHELD);
    }

    @EventListener
    void onCaregiverLinkRequested(final CaregiverLinkRequestedEvent event) {
        caregiverLinkRequested.notifyCaregiverLinkRequested(
                event.linkId(), event.clientPhone(), event.caregiverFullName());
    }
}
