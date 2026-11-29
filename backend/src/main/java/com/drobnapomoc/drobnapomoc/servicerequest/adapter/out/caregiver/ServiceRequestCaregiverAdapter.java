package com.drobnapomoc.drobnapomoc.servicerequest.adapter.out.caregiver;

import com.drobnapomoc.drobnapomoc.caregiver.application.port.in.CaregiverClientAccessUseCase;
import com.drobnapomoc.drobnapomoc.servicerequest.application.port.out.ServiceRequestCaregiverPort;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
class ServiceRequestCaregiverAdapter implements ServiceRequestCaregiverPort {

    private final CaregiverClientAccessUseCase caregiverClientAccess;

    @Override
    public boolean canUseClientForRequest(final long accountId, final long clientId) {
        return caregiverClientAccess.canUseClientForRequest(accountId, clientId);
    }
}
