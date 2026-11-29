package com.drobnapomoc.drobnapomoc.offer.application.port.out;

import com.drobnapomoc.drobnapomoc.offer.domain.NewOffer;
import com.drobnapomoc.drobnapomoc.offer.domain.Offer;
import com.drobnapomoc.drobnapomoc.offer.domain.OfferStatus;
import com.drobnapomoc.drobnapomoc.shared.domain.DecisionChannel;
import com.drobnapomoc.drobnapomoc.shared.domain.pagination.Page;
import com.drobnapomoc.drobnapomoc.shared.domain.pagination.PageRequest;
import org.jspecify.annotations.Nullable;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

public interface OfferRepository {

    Offer create(NewOffer offer);

    Optional<Offer> findById(long id);

    Optional<Offer> findByIdAndContractor(long id, long contractorId);

    Optional<Offer> findByIdAndRequest(long id, long serviceRequestId);

    /** Newest first; optional status filter when non-null. */
    Page<Offer> findByContractor(long contractorId, @Nullable OfferStatus status, PageRequest page);

    /** Newest first. */
    List<Offer> findByRequest(long serviceRequestId);

    boolean hasSubmittedOffer(long serviceRequestId, long contractorId);

    boolean withdraw(long id, Instant decidedAt);

    boolean accept(long id, Instant decidedAt, DecisionChannel channel);

    boolean reject(long id, Instant decidedAt, DecisionChannel channel);

    int rejectOtherSubmitted(long serviceRequestId, long acceptedOfferId, Instant decidedAt);

    boolean cancelAccepted(long id, Instant decidedAt);

    int cancelSubmittedForRequests(List<Long> serviceRequestIds, Instant decidedAt);
}
