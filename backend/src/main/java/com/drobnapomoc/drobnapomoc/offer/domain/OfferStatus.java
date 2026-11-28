package com.drobnapomoc.drobnapomoc.offer.domain;

/**
 * Lifecycle status of a contractor offer.
 */
public enum OfferStatus {

    /**
     * Submitted by a contractor and awaiting a decision.
     */
    SUBMITTED,

    /**
     * Accepted by the client, caregiver or consultant.
     */
    ACCEPTED,

    /**
     * Rejected manually or automatically after another offer was accepted.
     */
    REJECTED,

    /**
     * Withdrawn by the contractor who submitted it.
     */
    WITHDRAWN,

    /**
     * Cancelled because the service request was cancelled or expired.
     */
    CANCELLED
}
