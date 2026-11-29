package com.drobnapomoc.drobnapomoc.offer.application.port.out;

public interface OfferAccessLinkPort {

    /** Verifies a usable {@code REVIEW_OFFERS} link; unknown or other-purpose tokens give 404, unusable ones 410. */
    OfferLinkGrant verifyReviewOffers(String token);

    /** Uses up the link within the caller's transaction. */
    void markUsed(long tokenId);
}
