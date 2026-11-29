package com.drobnapomoc.drobnapomoc.servicerequest.adapter.in.web;

import com.drobnapomoc.drobnapomoc.api.AdminServiceRequestsApiDelegate;
import com.drobnapomoc.drobnapomoc.api.model.CancelServiceRequestInputRest;
import com.drobnapomoc.drobnapomoc.api.model.ServiceRequestListRest;
import com.drobnapomoc.drobnapomoc.api.model.ServiceRequestRest;
import com.drobnapomoc.drobnapomoc.servicerequest.application.port.in.CancelServiceRequestUseCase;
import com.drobnapomoc.drobnapomoc.servicerequest.application.port.in.GetServiceRequestUseCase;
import com.drobnapomoc.drobnapomoc.servicerequest.application.port.in.ListAllServiceRequestsUseCase;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Component;

import java.util.Objects;

@Component
@RequiredArgsConstructor
public class AdminServiceRequestsApiDelegateImpl implements AdminServiceRequestsApiDelegate {

    private final ListAllServiceRequestsUseCase listAllUseCase;
    private final GetServiceRequestUseCase getUseCase;
    private final CancelServiceRequestUseCase cancelUseCase;
    private final ServiceRequestWebMapper mapper;

    @Override
    public ResponseEntity<ServiceRequestListRest> listAllServiceRequests(final HttpServletRequest servletRequest) {
        return ResponseEntity.ok(new ServiceRequestListRest(mapper.toRestRequests(listAllUseCase.listAll())));
    }

    @Override
    public ResponseEntity<ServiceRequestRest> getServiceRequest(
            final Long serviceRequestId,
            final HttpServletRequest servletRequest
    ) {
        return ResponseEntity.ok(mapper.toRest(getUseCase.get(serviceRequestId)));
    }

    @Override
    public ResponseEntity<ServiceRequestRest> adminCancelServiceRequest(
            final Long serviceRequestId,
            final CancelServiceRequestInputRest input,
            final HttpServletRequest servletRequest
    ) {
        Objects.requireNonNull(input, "Dane anulowania nie mogą być puste");
        return ResponseEntity.ok(mapper.toRest(cancelUseCase.cancel(serviceRequestId, input.getReason())));
    }
}
