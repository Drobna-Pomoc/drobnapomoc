package com.drobnapomoc.drobnapomoc.offer.application.port.in;

import com.drobnapomoc.drobnapomoc.offer.domain.Offer;

public interface AdminAcceptOfferUseCase {

    Offer adminAccept(long serviceRequestId, long offerId);
}
