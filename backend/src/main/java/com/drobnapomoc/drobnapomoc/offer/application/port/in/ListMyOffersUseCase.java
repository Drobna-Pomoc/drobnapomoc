package com.drobnapomoc.drobnapomoc.offer.application.port.in;

import com.drobnapomoc.drobnapomoc.offer.domain.Offer;
import com.drobnapomoc.drobnapomoc.offer.domain.OfferStatus;
import org.jspecify.annotations.Nullable;

import java.util.List;

public interface ListMyOffersUseCase {

    List<Offer> listMine(@Nullable OfferStatus status);
}
