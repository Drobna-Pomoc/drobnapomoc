package com.drobnapomoc.drobnapomoc.offer.application.port.in;

import java.time.Instant;
import java.util.List;

public interface CancelSubmittedOffersUseCase {

    /** Moves the {@code SUBMITTED} offers of the given service requests to {@code CANCELLED}. */
    int cancelSubmittedForRequests(List<Long> serviceRequestIds, Instant now);
}
