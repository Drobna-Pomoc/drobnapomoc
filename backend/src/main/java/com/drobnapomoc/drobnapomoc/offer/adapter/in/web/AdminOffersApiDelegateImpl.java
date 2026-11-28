package com.drobnapomoc.drobnapomoc.offer.adapter.in.web;

import com.drobnapomoc.drobnapomoc.api.AdminOffersApiDelegate;
import com.drobnapomoc.drobnapomoc.api.model.OfferRest;
import com.drobnapomoc.drobnapomoc.offer.application.port.in.AdminAcceptOfferUseCase;
import com.drobnapomoc.drobnapomoc.offer.application.port.in.AdminRejectOfferUseCase;
import com.drobnapomoc.drobnapomoc.offer.application.port.in.GetOfferUseCase;
import com.drobnapomoc.drobnapomoc.offer.application.port.in.ListServiceRequestOffersUseCase;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Component;

import java.util.List;

@Component
@RequiredArgsConstructor
public class AdminOffersApiDelegateImpl implements AdminOffersApiDelegate {

    private final ListServiceRequestOffersUseCase listForRequestUseCase;
    private final GetOfferUseCase getUseCase;
    private final AdminAcceptOfferUseCase adminAcceptUseCase;
    private final AdminRejectOfferUseCase adminRejectUseCase;
    private final OfferWebMapper mapper;

    @Override
    public ResponseEntity<List<OfferRest>> listOffersForServiceRequest(
            final Long serviceRequestId,
            final HttpServletRequest servletRequest
    ) {
        return ResponseEntity.ok(mapper.toRestOffers(listForRequestUseCase.listForServiceRequest(serviceRequestId)));
    }

    @Override
    public ResponseEntity<OfferRest> getOffer(
            final Long offerId,
            final HttpServletRequest servletRequest
    ) {
        return ResponseEntity.ok(mapper.toRest(getUseCase.get(offerId)));
    }

    @Override
    public ResponseEntity<OfferRest> adminAcceptOffer(
            final Long serviceRequestId,
            final Long offerId,
            final HttpServletRequest servletRequest
    ) {
        return ResponseEntity.ok(mapper.toRest(adminAcceptUseCase.adminAccept(serviceRequestId, offerId)));
    }

    @Override
    public ResponseEntity<OfferRest> adminRejectOffer(
            final Long serviceRequestId,
            final Long offerId,
            final HttpServletRequest servletRequest
    ) {
        return ResponseEntity.ok(mapper.toRest(adminRejectUseCase.adminReject(serviceRequestId, offerId)));
    }
}
