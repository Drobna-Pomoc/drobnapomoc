package com.drobnapomoc.drobnapomoc.shared.domain.exception;

public class AccessLinkNotFoundException extends RuntimeException {

    public AccessLinkNotFoundException() {
        super("Access link not found.");
    }
}
