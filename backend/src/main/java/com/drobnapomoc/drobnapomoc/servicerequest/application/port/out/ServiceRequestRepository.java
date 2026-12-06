package com.drobnapomoc.drobnapomoc.servicerequest.application.port.out;

import com.drobnapomoc.drobnapomoc.servicerequest.domain.NewServiceRequest;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.ServiceRequest;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.ServiceRequestClient;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.ServiceRequestListing;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.ServiceRequestOfferView;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.ServiceRequestRecipients;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.ServiceRequestStatus;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.filter.AdminServiceRequestFilter;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.filter.MyServiceRequestFilter;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.filter.OpenServiceRequestFilter;
import com.drobnapomoc.drobnapomoc.shared.domain.pagination.Page;
import com.drobnapomoc.drobnapomoc.shared.domain.pagination.PageRequest;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.Set;

public interface ServiceRequestRepository {

    long createClient(ServiceRequestClient client);

    ServiceRequest create(NewServiceRequest request);

    Optional<ServiceRequest> findById(long id);

    Optional<ServiceRequest> findByIdAndCreator(long id, long accountId);

    Page<ServiceRequest> findAccessible(long accountId, MyServiceRequestFilter filter, PageRequest page);

    Page<ServiceRequest> findAll(AdminServiceRequestFilter filter, PageRequest page);

    /** {@code NEW} and {@code PRICED} requests with {@code expiresAt} after {@code now}, newest first. */
    Page<ServiceRequestListing> findOpen(OpenServiceRequestFilter filter, Instant now, PageRequest page);

    Optional<ServiceRequestListing> findOpenById(long id, Instant now);

    Optional<ServiceRequestOfferView> findOfferViewById(long id);

    Optional<ServiceRequestRecipients> findRecipients(long id);

    boolean canManageRequest(long id, long accountId);

    boolean markAccepted(long id, Instant now);

    boolean changeStatus(long id, Set<ServiceRequestStatus> from, ServiceRequestStatus to, Instant now);

    boolean reopen(long id, Instant now, Instant extendedExpiresAt);

    /** {@code NEW | PRICED -> CANCELLED} with the reason. */
    boolean cancel(long id, String reason, Instant now);

    /** Moves {@code NEW | PRICED} requests with {@code expiresAt} not after {@code now} to {@code EXPIRED}. */
    List<Long> expireOverdue(Instant now);
}
