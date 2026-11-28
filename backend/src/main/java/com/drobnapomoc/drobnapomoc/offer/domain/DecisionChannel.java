package com.drobnapomoc.drobnapomoc.offer.domain;

/**
 * Channel through which a decision on an offer was recorded.
 */
public enum DecisionChannel {

    /**
     * Decision recorded via a one-time link sent to the client.
     */
    LINK,

    /**
     * Decision recorded by an authenticated user in the web or mobile application.
     */
    APP,

    /**
     * Decision recorded manually by a consultant or admin on behalf of the client.
     */
    CONSULTANT
}
