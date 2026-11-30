package com.drobnapomoc.drobnapomoc.servicerequest.application.port.in;

import com.drobnapomoc.drobnapomoc.servicerequest.domain.ServiceRequestOfferView;

import java.time.Instant;
import java.util.Optional;

public interface ServiceRequestForOfferUseCase {

    Optional<ServiceRequestOfferView> findForOffer(long serviceRequestId);

    boolean canManageRequest(long serviceRequestId, long accountId);

    /**
     * Atomically transitions an open, non-expired service request to {@code ACCEPTED}.
     *
     * @return {@code true} if the request was open and updated, {@code false} otherwise
     */
    boolean markAccepted(long serviceRequestId, Instant now);
}
