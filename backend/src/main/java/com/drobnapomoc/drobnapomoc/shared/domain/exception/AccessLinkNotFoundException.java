package com.drobnapomoc.drobnapomoc.shared.domain.exception;

/** The link token is unknown, or it is used on an endpoint of another purpose. */
public class AccessLinkNotFoundException extends RuntimeException {

    public AccessLinkNotFoundException() {
        super("Access link not found.");
    }
}
