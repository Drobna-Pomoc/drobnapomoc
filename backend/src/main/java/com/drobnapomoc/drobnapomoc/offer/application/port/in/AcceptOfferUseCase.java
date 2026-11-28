package com.drobnapomoc.drobnapomoc.offer.application.port.in;

import com.drobnapomoc.drobnapomoc.offer.domain.Offer;

public interface AcceptOfferUseCase {

    Offer accept(long serviceRequestId, long offerId);
}
