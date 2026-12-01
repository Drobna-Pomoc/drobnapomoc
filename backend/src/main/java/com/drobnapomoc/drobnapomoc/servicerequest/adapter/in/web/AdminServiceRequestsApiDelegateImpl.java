package com.drobnapomoc.drobnapomoc.servicerequest.adapter.in.web;

import com.drobnapomoc.drobnapomoc.api.AdminServiceRequestsApiDelegate;
import com.drobnapomoc.drobnapomoc.api.model.CancelServiceRequestInputRest;
import com.drobnapomoc.drobnapomoc.api.model.ServiceRequestListRest;
import com.drobnapomoc.drobnapomoc.api.model.ServiceRequestRest;
import com.drobnapomoc.drobnapomoc.api.model.ServiceRequestStatusRest;
import com.drobnapomoc.drobnapomoc.servicerequest.application.port.in.CancelServiceRequestUseCase;
import com.drobnapomoc.drobnapomoc.servicerequest.application.port.in.GetServiceRequestUseCase;
import com.drobnapomoc.drobnapomoc.servicerequest.application.port.in.ListAllServiceRequestsUseCase;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.filter.AdminServiceRequestFilter;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.filter.AvailabilityRange;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.filter.ClientSearch;
import com.drobnapomoc.drobnapomoc.shared.web.Pagination;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.util.List;
import java.util.Objects;

@Component
@RequiredArgsConstructor
public class AdminServiceRequestsApiDelegateImpl implements AdminServiceRequestsApiDelegate {

    private final ListAllServiceRequestsUseCase listAllUseCase;
    private final GetServiceRequestUseCase getUseCase;
    private final CancelServiceRequestUseCase cancelUseCase;
    private final ServiceRequestWebMapper mapper;

    @Override
    public ResponseEntity<ServiceRequestListRest> listAllServiceRequests(
            final @Nullable List<ServiceRequestStatusRest> status,
            final @Nullable List<Long> categoryId,
            final @Nullable List<Long> cityId,
            final @Nullable List<Long> districtId,
            final @Nullable LocalDate availableFrom,
            final @Nullable LocalDate availableTo,
            final @Nullable Long clientId,
            final @Nullable String client,
            final @Nullable Integer page,
            final @Nullable Integer size,
            final HttpServletRequest servletRequest
    ) {
        final var filter = new AdminServiceRequestFilter(
                mapper.toStatuses(status),
                mapper.toIds(categoryId),
                mapper.toPlace(cityId, districtId),
                new AvailabilityRange(availableFrom, availableTo),
                clientId,
                ClientSearch.of(client)
        );
        final var result = listAllUseCase.listAll(filter, Pagination.request(page, size));
        return ResponseEntity.ok(new ServiceRequestListRest(mapper.toRestRequests(result.items())).page(Pagination.pageInfo(result)));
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
