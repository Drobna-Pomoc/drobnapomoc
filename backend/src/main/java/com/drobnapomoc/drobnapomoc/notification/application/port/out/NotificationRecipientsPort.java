package com.drobnapomoc.drobnapomoc.notification.application.port.out;

public interface NotificationRecipientsPort {

    NotificationRecipients find(long serviceRequestId);
}
