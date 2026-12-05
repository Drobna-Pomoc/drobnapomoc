package com.drobnapomoc.drobnapomoc.offer.application.port.in;

import com.drobnapomoc.drobnapomoc.offer.domain.Offer;

public interface RejectOfferUseCase {

    Offer reject(long accountId, long serviceRequestId, long offerId);
}
