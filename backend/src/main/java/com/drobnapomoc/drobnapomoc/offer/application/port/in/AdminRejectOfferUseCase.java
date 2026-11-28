package com.drobnapomoc.drobnapomoc.offer.application.port.in;

import com.drobnapomoc.drobnapomoc.offer.domain.Offer;

public interface AdminRejectOfferUseCase {

    Offer adminReject(long serviceRequestId, long offerId);
}
