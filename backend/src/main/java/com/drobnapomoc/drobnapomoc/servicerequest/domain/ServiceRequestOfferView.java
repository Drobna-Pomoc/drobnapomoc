package com.drobnapomoc.drobnapomoc.servicerequest.domain;

import org.jspecify.annotations.Nullable;

import java.time.Instant;
import java.util.Objects;

/**
 * Minimal service request state exposed to other modules (such as {@code offer}).
 */
public record ServiceRequestOfferView(
        long id,
        ServiceRequestStatus status,
        Instant expiresAt,
        @Nullable Long createdBy
) {

    public ServiceRequestOfferView {
        Objects.requireNonNull(status, "Status cannot be null");
        Objects.requireNonNull(expiresAt, "ExpiresAt cannot be null");
    }

    public boolean isOpen(final Instant now) {
        return (status == ServiceRequestStatus.NEW || status == ServiceRequestStatus.PRICED)
                && expiresAt.isAfter(now);
    }
}
