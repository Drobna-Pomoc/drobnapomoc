package com.drobnapomoc.drobnapomoc.servicerequest.adapter.in.web;

import com.drobnapomoc.drobnapomoc.api.ContractorServiceRequestsApiDelegate;
import com.drobnapomoc.drobnapomoc.api.model.ServiceRequestListingListRest;
import com.drobnapomoc.drobnapomoc.api.model.ServiceRequestListingRest;
import com.drobnapomoc.drobnapomoc.servicerequest.application.port.in.GetOpenServiceRequestUseCase;
import com.drobnapomoc.drobnapomoc.servicerequest.application.port.in.ListOpenServiceRequestsUseCase;
import com.drobnapomoc.drobnapomoc.shared.web.Pagination;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class ContractorServiceRequestsApiDelegateImpl implements ContractorServiceRequestsApiDelegate {

    private final ListOpenServiceRequestsUseCase listOpenUseCase;
    private final GetOpenServiceRequestUseCase getOpenUseCase;
    private final ServiceRequestWebMapper mapper;

    @Override
    public ResponseEntity<ServiceRequestListingListRest> listOpenServiceRequests(
            final @Nullable Integer page,
            final @Nullable Integer size,
            final HttpServletRequest servletRequest
    ) {
        final var result = listOpenUseCase.listOpen(Pagination.request(page, size));
        return ResponseEntity.ok(new ServiceRequestListingListRest(mapper.toRestListings(result.items())).page(Pagination.pageInfo(result)));
    }

    @Override
    public ResponseEntity<ServiceRequestListingRest> getOpenServiceRequest(
            final Long serviceRequestId,
            final HttpServletRequest servletRequest
    ) {
        return ResponseEntity.ok(mapper.toRest(getOpenUseCase.getOpen(serviceRequestId)));
    }
}
