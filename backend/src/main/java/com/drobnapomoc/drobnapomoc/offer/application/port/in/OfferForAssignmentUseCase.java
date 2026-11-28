package com.drobnapomoc.drobnapomoc.offer.application.port.in;

import java.time.Instant;

public interface OfferForAssignmentUseCase {

    boolean cancelAccepted(long offerId, Instant now);
}
