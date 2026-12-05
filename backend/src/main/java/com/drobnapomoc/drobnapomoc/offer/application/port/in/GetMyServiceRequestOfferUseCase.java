package com.drobnapomoc.drobnapomoc.offer.application.port.in;

import com.drobnapomoc.drobnapomoc.offer.domain.Offer;

public interface GetMyServiceRequestOfferUseCase {

    Offer getForMyServiceRequest(long accountId, long serviceRequestId, long offerId);
}
