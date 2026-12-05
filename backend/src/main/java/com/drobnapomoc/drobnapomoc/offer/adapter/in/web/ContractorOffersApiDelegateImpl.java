package com.drobnapomoc.drobnapomoc.offer.adapter.in.web;

import com.drobnapomoc.drobnapomoc.api.ContractorOffersApiDelegate;
import com.drobnapomoc.drobnapomoc.api.model.CreateOfferInputRest;
import com.drobnapomoc.drobnapomoc.api.model.OfferListRest;
import com.drobnapomoc.drobnapomoc.api.model.OfferRest;
import com.drobnapomoc.drobnapomoc.api.model.OfferStatusRest;
import com.drobnapomoc.drobnapomoc.offer.application.port.in.GetMyOfferUseCase;
import com.drobnapomoc.drobnapomoc.offer.application.port.in.ListMyOffersUseCase;
import com.drobnapomoc.drobnapomoc.offer.application.port.in.SubmitOfferUseCase;
import com.drobnapomoc.drobnapomoc.offer.application.port.in.WithdrawOfferUseCase;
import com.drobnapomoc.drobnapomoc.shared.security.CurrentUser;
import com.drobnapomoc.drobnapomoc.shared.web.Pagination;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Component;

import java.util.Objects;

@Component
@RequiredArgsConstructor
public class ContractorOffersApiDelegateImpl implements ContractorOffersApiDelegate {

    private final SubmitOfferUseCase submitUseCase;
    private final CurrentUser currentUser;
    private final ListMyOffersUseCase listMyUseCase;
    private final GetMyOfferUseCase getMyUseCase;
    private final WithdrawOfferUseCase withdrawUseCase;
    private final OfferWebMapper mapper;

    @Override
    public ResponseEntity<OfferRest> submitOffer(
            final Long serviceRequestId,
            final CreateOfferInputRest input,
            final HttpServletRequest servletRequest
    ) {
        Objects.requireNonNull(input, "Dane oferty nie mogą być puste");
        final var created = submitUseCase.submit(currentUser.id(), mapper.toCommand(serviceRequestId, input));
        return ResponseEntity.status(HttpStatus.CREATED).body(mapper.toRest(created));
    }

    @Override
    public ResponseEntity<OfferListRest> listMyOffers(
            final @Nullable OfferStatusRest status,
            final @Nullable Integer page,
            final @Nullable Integer size,
            final HttpServletRequest servletRequest
    ) {
        final var result = listMyUseCase.listMine(currentUser.id(), mapper.toDomain(status), Pagination.request(page, size));
        return ResponseEntity.ok(new OfferListRest(mapper.toRestOffers(result.items())).page(Pagination.pageInfo(result)));
    }

    @Override
    public ResponseEntity<OfferRest> getMyOffer(
            final Long offerId,
            final HttpServletRequest servletRequest
    ) {
        return ResponseEntity.ok(mapper.toRest(getMyUseCase.getMine(currentUser.id(), offerId)));
    }

    @Override
    public ResponseEntity<OfferRest> withdrawOffer(
            final Long offerId,
            final HttpServletRequest servletRequest
    ) {
        return ResponseEntity.ok(mapper.toRest(withdrawUseCase.withdraw(currentUser.id(), offerId)));
    }
}
