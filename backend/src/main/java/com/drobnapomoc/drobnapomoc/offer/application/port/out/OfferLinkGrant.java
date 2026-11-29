package com.drobnapomoc.drobnapomoc.offer.application.port.out;

/** A verified review-offers link: the token to use up and the request whose offers it shows. */
public record OfferLinkGrant(long tokenId, long serviceRequestId) {
}
