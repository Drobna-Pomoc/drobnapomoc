package com.drobnapomoc.drobnapomoc.shared.domain.exception;

public class AccessLinkExpiredException extends RuntimeException {

    public AccessLinkExpiredException() {
        super("Access link expired, used or revoked.");
    }
}
