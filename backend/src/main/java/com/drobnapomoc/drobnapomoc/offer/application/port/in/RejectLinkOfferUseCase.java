package com.drobnapomoc.drobnapomoc.offer.application.port.in;

import com.drobnapomoc.drobnapomoc.offer.domain.Offer;

public interface RejectLinkOfferUseCase {

    Offer rejectThroughLink(String token, long offerId);
}
