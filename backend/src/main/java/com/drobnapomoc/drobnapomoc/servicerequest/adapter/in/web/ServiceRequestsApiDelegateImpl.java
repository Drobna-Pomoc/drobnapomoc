package com.drobnapomoc.drobnapomoc.servicerequest.adapter.in.web;

import com.drobnapomoc.drobnapomoc.api.ServiceRequestsApiDelegate;
import com.drobnapomoc.drobnapomoc.api.model.CancelServiceRequestInputRest;
import com.drobnapomoc.drobnapomoc.api.model.CreateServiceRequestInputRest;
import com.drobnapomoc.drobnapomoc.api.model.ServiceRequestListRest;
import com.drobnapomoc.drobnapomoc.api.model.ServiceRequestRest;
import com.drobnapomoc.drobnapomoc.api.model.ServiceRequestStatusRest;
import com.drobnapomoc.drobnapomoc.servicerequest.application.port.in.CancelMyServiceRequestUseCase;
import com.drobnapomoc.drobnapomoc.servicerequest.application.port.in.CreateServiceRequestUseCase;
import com.drobnapomoc.drobnapomoc.servicerequest.application.port.in.GetMyServiceRequestUseCase;
import com.drobnapomoc.drobnapomoc.servicerequest.application.port.in.ListMyServiceRequestsUseCase;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.filter.MyServiceRequestFilter;
import com.drobnapomoc.drobnapomoc.shared.security.CurrentUser;
import com.drobnapomoc.drobnapomoc.shared.web.Pagination;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Objects;

@Component
@RequiredArgsConstructor
public class ServiceRequestsApiDelegateImpl implements ServiceRequestsApiDelegate {

    private final CreateServiceRequestUseCase createUseCase;
    private final CurrentUser currentUser;
    private final ListMyServiceRequestsUseCase listMyUseCase;
    private final GetMyServiceRequestUseCase getMyUseCase;
    private final CancelMyServiceRequestUseCase cancelMineUseCase;
    private final ServiceRequestWebMapper mapper;

    @Override
    public ResponseEntity<ServiceRequestRest> createServiceRequest(
            final CreateServiceRequestInputRest input,
            final HttpServletRequest servletRequest
    ) {
        Objects.requireNonNull(input, "Dane zgłoszenia nie mogą być puste");
        final var created = createUseCase.create(currentUser.findId().orElse(null), mapper.toCommand(input));
        return ResponseEntity.status(HttpStatus.CREATED).body(mapper.toRest(created));
    }

    @Override
    public ResponseEntity<ServiceRequestListRest> listMyServiceRequests(
            final @Nullable List<ServiceRequestStatusRest> status,
            final @Nullable Integer page,
            final @Nullable Integer size,
            final HttpServletRequest servletRequest
    ) {
        final var result = listMyUseCase.listMine(
                currentUser.id(), new MyServiceRequestFilter(mapper.toStatuses(status)), Pagination.request(page, size));
        return ResponseEntity.ok(new ServiceRequestListRest(mapper.toRestRequests(result.items())).page(Pagination.pageInfo(result)));
    }

    @Override
    public ResponseEntity<ServiceRequestRest> getMyServiceRequest(
            final Long serviceRequestId,
            final HttpServletRequest servletRequest
    ) {
        return ResponseEntity.ok(mapper.toRest(getMyUseCase.getMine(currentUser.id(), serviceRequestId)));
    }

    @Override
    public ResponseEntity<ServiceRequestRest> cancelMyServiceRequest(
            final Long serviceRequestId,
            final CancelServiceRequestInputRest input,
            final HttpServletRequest servletRequest
    ) {
        Objects.requireNonNull(input, "Dane anulowania nie mogą być puste");
        return ResponseEntity.ok(mapper.toRest(cancelMineUseCase.cancelMine(currentUser.id(), serviceRequestId, input.getReason())));
    }
}
