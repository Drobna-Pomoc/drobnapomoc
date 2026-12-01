package com.drobnapomoc.drobnapomoc.offer.adapter.out.accesslink;

import com.drobnapomoc.drobnapomoc.accesslink.application.port.in.UseAccessLinkUseCase;
import com.drobnapomoc.drobnapomoc.accesslink.application.port.in.VerifyAccessLinkUseCase;
import com.drobnapomoc.drobnapomoc.accesslink.domain.TokenPurpose;
import com.drobnapomoc.drobnapomoc.offer.application.port.out.OfferAccessLinkPort;
import com.drobnapomoc.drobnapomoc.offer.application.port.out.OfferLinkGrant;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.util.Objects;
import java.util.Set;

@Component
@RequiredArgsConstructor
class OfferAccessLinkAdapter implements OfferAccessLinkPort {

    private final VerifyAccessLinkUseCase verifyAccessLink;
    private final UseAccessLinkUseCase useAccessLink;

    @Override
    public OfferLinkGrant verifyReviewOffers(final String token) {
        final var grant = verifyAccessLink.verify(token, Set.of(TokenPurpose.REVIEW_OFFERS));
        final var serviceRequestId = Objects.requireNonNull(
                grant.serviceRequestId(), "Offer review link must reference a service request");
        return new OfferLinkGrant(grant.tokenId(), serviceRequestId);
    }

    @Override
    public void markUsed(final long tokenId) {
        useAccessLink.markUsed(tokenId);
    }
}
