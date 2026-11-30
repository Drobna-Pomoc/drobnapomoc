package com.drobnapomoc.drobnapomoc.caregiver.application.port.in;

public interface CaregiverClientAccessUseCase {

    boolean canUseClientForRequest(long accountId, long clientId);
}
