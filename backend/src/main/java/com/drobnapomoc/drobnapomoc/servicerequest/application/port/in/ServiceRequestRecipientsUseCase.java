package com.drobnapomoc.drobnapomoc.servicerequest.application.port.in;

import com.drobnapomoc.drobnapomoc.servicerequest.domain.ServiceRequestRecipients;

import java.util.Optional;

public interface ServiceRequestRecipientsUseCase {

    Optional<ServiceRequestRecipients> findRecipients(long serviceRequestId);
}
