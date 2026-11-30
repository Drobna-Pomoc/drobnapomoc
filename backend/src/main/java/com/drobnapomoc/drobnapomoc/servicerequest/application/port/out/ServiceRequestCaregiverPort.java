package com.drobnapomoc.drobnapomoc.servicerequest.application.port.out;

public interface ServiceRequestCaregiverPort {

    boolean canUseClientForRequest(long accountId, long clientId);
}
