package com.drobnapomoc.drobnapomoc.servicerequest.adapter.in.web;

import com.drobnapomoc.drobnapomoc.api.ContractorServiceRequestsApiDelegate;
import com.drobnapomoc.drobnapomoc.api.model.ServiceRequestListingListRest;
import com.drobnapomoc.drobnapomoc.api.model.ServiceRequestListingRest;
import com.drobnapomoc.drobnapomoc.servicerequest.application.port.in.GetOpenServiceRequestUseCase;
import com.drobnapomoc.drobnapomoc.servicerequest.application.port.in.ListOpenServiceRequestsUseCase;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.filter.AvailabilityRange;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.filter.OpenServiceRequestFilter;
import com.drobnapomoc.drobnapomoc.shared.security.CurrentUser;
import com.drobnapomoc.drobnapomoc.shared.web.Pagination;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.util.List;

@Component
@RequiredArgsConstructor
public class ContractorServiceRequestsApiDelegateImpl implements ContractorServiceRequestsApiDelegate {

    private final ListOpenServiceRequestsUseCase listOpenUseCase;
    private final CurrentUser currentUser;
    private final GetOpenServiceRequestUseCase getOpenUseCase;
    private final ServiceRequestWebMapper mapper;

    @Override
    public ResponseEntity<ServiceRequestListingListRest> listOpenServiceRequests(
            final @Nullable List<Long> categoryId,
            final @Nullable List<Long> cityId,
            final @Nullable List<Long> districtId,
            final @Nullable LocalDate availableFrom,
            final @Nullable LocalDate availableTo,
            final @Nullable Integer page,
            final @Nullable Integer size,
            final HttpServletRequest servletRequest
    ) {
        final var filter = new OpenServiceRequestFilter(
                mapper.toIds(categoryId),
                mapper.toPlace(cityId, districtId),
                new AvailabilityRange(availableFrom, availableTo)
        );
        final var result = listOpenUseCase.listOpen(currentUser.id(), filter, Pagination.request(page, size));
        return ResponseEntity.ok(new ServiceRequestListingListRest(mapper.toRestListings(result.items())).page(Pagination.pageInfo(result)));
    }

    @Override
    public ResponseEntity<ServiceRequestListingRest> getOpenServiceRequest(
            final Long serviceRequestId,
            final HttpServletRequest servletRequest
    ) {
        return ResponseEntity.ok(mapper.toRest(getOpenUseCase.getOpen(currentUser.id(), serviceRequestId)));
    }
}
