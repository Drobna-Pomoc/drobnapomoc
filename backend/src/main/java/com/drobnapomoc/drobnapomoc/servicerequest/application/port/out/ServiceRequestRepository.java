package com.drobnapomoc.drobnapomoc.servicerequest.application.port.out;

import com.drobnapomoc.drobnapomoc.servicerequest.domain.NewServiceRequest;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.ServiceRequest;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.ServiceRequestListing;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.ServiceRequestOfferView;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.ServiceRequestStatus;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.Set;

public interface ServiceRequestRepository {

    ServiceRequest create(NewServiceRequest request);

    Optional<ServiceRequest> findById(long id);

    Optional<ServiceRequest> findByIdAndCreator(long id, long accountId);

    /** Newest first. */
    List<ServiceRequest> findByCreator(long accountId);

    /** Newest first. */
    List<ServiceRequest> findAll();

    /** {@code NEW} and {@code PRICED} requests with {@code expiresAt} after {@code now}, newest first. */
    List<ServiceRequestListing> findOpen(Instant now);

    Optional<ServiceRequestListing> findOpenById(long id, Instant now);

    Optional<ServiceRequestOfferView> findOfferViewById(long id);

    boolean markAccepted(long id, Instant now);

    /** Moves the request to {@code to} only when its current status is one of {@code from}. */
    boolean changeStatus(long id, Set<ServiceRequestStatus> from, ServiceRequestStatus to, Instant now);

    /**
     * Moves an assigned request back to {@code PRICED} or {@code NEW}; {@code expiresAt} becomes
     * {@code extendedExpiresAt} only when it is not after {@code now}.
     */
    boolean reopen(long id, Instant now, Instant extendedExpiresAt);
}
