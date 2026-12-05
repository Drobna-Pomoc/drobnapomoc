package com.drobnapomoc.drobnapomoc.servicerequest.application.port.in;

import com.drobnapomoc.drobnapomoc.servicerequest.application.command.CreateServiceRequestCommand;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.ServiceRequest;
import org.jspecify.annotations.Nullable;

public interface CreateServiceRequestUseCase {

    ServiceRequest create(@Nullable Long accountId, CreateServiceRequestCommand command);
}
