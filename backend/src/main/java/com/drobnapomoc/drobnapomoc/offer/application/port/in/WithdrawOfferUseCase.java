package com.drobnapomoc.drobnapomoc.offer.application.port.in;

import com.drobnapomoc.drobnapomoc.offer.domain.Offer;

public interface WithdrawOfferUseCase {

    Offer withdraw(long contractorId, long offerId);
}
