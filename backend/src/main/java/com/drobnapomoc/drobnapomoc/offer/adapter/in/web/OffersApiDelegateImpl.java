package com.drobnapomoc.drobnapomoc.offer.adapter.in.web;

import com.drobnapomoc.drobnapomoc.api.OffersApiDelegate;
import com.drobnapomoc.drobnapomoc.api.model.OfferListRest;
import com.drobnapomoc.drobnapomoc.api.model.OfferRest;
import com.drobnapomoc.drobnapomoc.offer.application.port.in.AcceptOfferUseCase;
import com.drobnapomoc.drobnapomoc.offer.application.port.in.GetMyServiceRequestOfferUseCase;
import com.drobnapomoc.drobnapomoc.offer.application.port.in.ListMyServiceRequestOffersUseCase;
import com.drobnapomoc.drobnapomoc.offer.application.port.in.RejectOfferUseCase;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class OffersApiDelegateImpl implements OffersApiDelegate {

    private final ListMyServiceRequestOffersUseCase listForMyRequestUseCase;
    private final GetMyServiceRequestOfferUseCase getForMyRequestUseCase;
    private final AcceptOfferUseCase acceptUseCase;
    private final RejectOfferUseCase rejectUseCase;
    private final OfferWebMapper mapper;

    @Override
    public ResponseEntity<OfferListRest> listOffersForMyServiceRequest(
            final Long serviceRequestId,
            final HttpServletRequest servletRequest
    ) {
        return ResponseEntity.ok(new OfferListRest(mapper.toRestOffers(listForMyRequestUseCase.listForMyServiceRequest(serviceRequestId))));
    }

    @Override
    public ResponseEntity<OfferRest> getOfferForMyServiceRequest(
            final Long serviceRequestId,
            final Long offerId,
            final HttpServletRequest servletRequest
    ) {
        return ResponseEntity.ok(mapper.toRest(getForMyRequestUseCase.getForMyServiceRequest(serviceRequestId, offerId)));
    }

    @Override
    public ResponseEntity<OfferRest> acceptOffer(
            final Long serviceRequestId,
            final Long offerId,
            final HttpServletRequest servletRequest
    ) {
        return ResponseEntity.ok(mapper.toRest(acceptUseCase.accept(serviceRequestId, offerId)));
    }

    @Override
    public ResponseEntity<OfferRest> rejectOffer(
            final Long serviceRequestId,
            final Long offerId,
            final HttpServletRequest servletRequest
    ) {
        return ResponseEntity.ok(mapper.toRest(rejectUseCase.reject(serviceRequestId, offerId)));
    }
}
