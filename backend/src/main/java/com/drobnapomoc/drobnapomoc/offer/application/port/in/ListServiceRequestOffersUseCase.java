package com.drobnapomoc.drobnapomoc.offer.application.port.in;

import com.drobnapomoc.drobnapomoc.offer.domain.Offer;

import java.util.List;

public interface ListServiceRequestOffersUseCase {

    List<Offer> listForServiceRequest(long serviceRequestId);
}
