package com.drobnapomoc.drobnapomoc.offer.application.port.out;

public interface OfferAccessLinkPort {

    OfferLinkGrant verifyReviewOffers(String token);

    void markUsed(long tokenId);
}
