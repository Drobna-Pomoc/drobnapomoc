package com.drobnapomoc.drobnapomoc.shared.domain.exception;

/** The link token expired, was already used or was revoked. */
public class AccessLinkExpiredException extends RuntimeException {

    public AccessLinkExpiredException() {
        super("Access link expired, used or revoked.");
    }
}
