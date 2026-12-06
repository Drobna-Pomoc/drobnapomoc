package com.drobnapomoc.drobnapomoc.offer.application.port.in;

import com.drobnapomoc.drobnapomoc.offer.application.command.SubmitOfferCommand;
import com.drobnapomoc.drobnapomoc.offer.domain.Offer;

public interface SubmitOfferUseCase {

    Offer submit(long contractorId, SubmitOfferCommand command);
}
