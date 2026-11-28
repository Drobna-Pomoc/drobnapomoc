package com.drobnapomoc.drobnapomoc.assignment.application.port.out;

import java.time.Instant;

public interface AssignmentOfferPort {

    boolean cancelAccepted(long offerId, Instant now);
}
