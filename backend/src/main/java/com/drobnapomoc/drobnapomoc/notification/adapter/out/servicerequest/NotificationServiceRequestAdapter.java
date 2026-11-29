package com.drobnapomoc.drobnapomoc.notification.adapter.out.servicerequest;

import com.drobnapomoc.drobnapomoc.notification.application.port.out.NotificationRecipients;
import com.drobnapomoc.drobnapomoc.notification.application.port.out.NotificationRecipientsPort;
import com.drobnapomoc.drobnapomoc.servicerequest.application.port.in.ServiceRequestRecipientsUseCase;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.NotifyTarget;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
class NotificationServiceRequestAdapter implements NotificationRecipientsPort {

    private final ServiceRequestRecipientsUseCase serviceRequestRecipients;

    @Override
    public NotificationRecipients find(final long serviceRequestId) {
        final var recipients = serviceRequestRecipients.findRecipients(serviceRequestId)
                .orElseThrow(() -> new IllegalStateException("Service request not found: " + serviceRequestId));
        return new NotificationRecipients(
                recipients.notifyPhone(),
                recipients.clientPhone(),
                recipients.notifyTarget() == NotifyTarget.CAREGIVER && recipients.creatorPhone() != null,
                recipients.expiresAt()
        );
    }
}
