package com.drobnapomoc.drobnapomoc.offer.application.port.out;

import java.time.Instant;
import java.util.Optional;

public interface OfferServiceRequestPort {

    Optional<OfferServiceRequest> findRequest(long serviceRequestId, Instant now);

    boolean markAccepted(long serviceRequestId, Instant now);
}
