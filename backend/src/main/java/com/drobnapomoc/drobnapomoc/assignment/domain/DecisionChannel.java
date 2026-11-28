package com.drobnapomoc.drobnapomoc.assignment.domain;

/**
 * Channel through which P1/P2 was recorded; in sync with the PostgreSQL {@code decision_channel} enum.
 */
public enum DecisionChannel {
    LINK,
    APP,
    CONSULTANT
}
