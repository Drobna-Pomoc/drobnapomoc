package com.drobnapomoc.drobnapomoc.servicerequest.application.port.in;

import com.drobnapomoc.drobnapomoc.servicerequest.domain.ServiceRequestListing;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.filter.OpenServiceRequestFilter;
import com.drobnapomoc.drobnapomoc.shared.domain.pagination.Page;
import com.drobnapomoc.drobnapomoc.shared.domain.pagination.PageRequest;

public interface ListOpenServiceRequestsUseCase {

    Page<ServiceRequestListing> listOpen(long contractorId, OpenServiceRequestFilter filter, PageRequest page);
}
