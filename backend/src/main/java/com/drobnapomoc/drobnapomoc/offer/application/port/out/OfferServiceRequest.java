package com.drobnapomoc.drobnapomoc.offer.application.port.out;

import org.jspecify.annotations.Nullable;

/**
 * Snapshot of a service request required by the offer module.
 */
public record OfferServiceRequest(
        long id,
        boolean open,
        @Nullable Long createdBy
) {
}
