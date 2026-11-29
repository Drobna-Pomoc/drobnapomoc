package com.drobnapomoc.drobnapomoc.offer.adapter.in.web;

import com.drobnapomoc.drobnapomoc.api.OfferLinksApiDelegate;
import com.drobnapomoc.drobnapomoc.api.model.LinkOfferListRest;
import com.drobnapomoc.drobnapomoc.api.model.LinkOfferRest;
import com.drobnapomoc.drobnapomoc.offer.application.port.in.AcceptLinkOfferUseCase;
import com.drobnapomoc.drobnapomoc.offer.application.port.in.ListLinkOffersUseCase;
import com.drobnapomoc.drobnapomoc.offer.application.port.in.RejectLinkOfferUseCase;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class OfferLinksApiDelegateImpl implements OfferLinksApiDelegate {

    private final ListLinkOffersUseCase listUseCase;
    private final AcceptLinkOfferUseCase acceptUseCase;
    private final RejectLinkOfferUseCase rejectUseCase;
    private final OfferWebMapper mapper;

    @Override
    public ResponseEntity<LinkOfferListRest> listLinkOffers(final String token, final HttpServletRequest servletRequest) {
        return ResponseEntity.ok(new LinkOfferListRest(mapper.toLinkRestOffers(listUseCase.listForLink(token))));
    }

    @Override
    public ResponseEntity<LinkOfferRest> acceptLinkOffer(
            final String token,
            final Long offerId,
            final HttpServletRequest servletRequest
    ) {
        return ResponseEntity.ok(mapper.toLinkRest(acceptUseCase.acceptThroughLink(token, offerId)));
    }

    @Override
    public ResponseEntity<LinkOfferRest> rejectLinkOffer(
            final String token,
            final Long offerId,
            final HttpServletRequest servletRequest
    ) {
        return ResponseEntity.ok(mapper.toLinkRest(rejectUseCase.rejectThroughLink(token, offerId)));
    }
}
