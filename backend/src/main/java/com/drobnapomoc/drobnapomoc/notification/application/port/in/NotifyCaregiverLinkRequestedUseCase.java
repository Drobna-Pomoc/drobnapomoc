package com.drobnapomoc.drobnapomoc.notification.application.port.in;

public interface NotifyCaregiverLinkRequestedUseCase {

    void notifyCaregiverLinkRequested(long caregiverLinkId, String seniorPhone, String caregiverFullName);
}
