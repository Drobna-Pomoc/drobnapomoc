package com.drobnapomoc.drobnapomoc.offer.application.port.in;

import com.drobnapomoc.drobnapomoc.offer.domain.Offer;

import java.util.List;

public interface ListMyServiceRequestOffersUseCase {

    List<Offer> listForMyServiceRequest(long accountId, long serviceRequestId);
}
