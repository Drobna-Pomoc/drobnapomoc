package com.drobnapomoc.drobnapomoc.offer.application.port.in;

import com.drobnapomoc.drobnapomoc.offer.domain.Offer;

public interface AcceptLinkOfferUseCase {

    Offer acceptThroughLink(String token, long offerId);
}
