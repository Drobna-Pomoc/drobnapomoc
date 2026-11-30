package com.drobnapomoc.drobnapomoc.caregiver.domain.exception;

public final class CaregiverLinkNotFoundException extends RuntimeException {

    public CaregiverLinkNotFoundException(final long linkId) {
        super("Caregiver link not found: " + linkId);
    }
}
