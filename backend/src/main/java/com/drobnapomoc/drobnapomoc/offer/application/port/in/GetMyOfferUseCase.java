package com.drobnapomoc.drobnapomoc.offer.application.port.in;

import com.drobnapomoc.drobnapomoc.offer.domain.Offer;

public interface GetMyOfferUseCase {

    Offer getMine(long contractorId, long offerId);
}
