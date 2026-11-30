package com.drobnapomoc.drobnapomoc.caregiver.domain.exception;

public final class CaregiverLinkAlreadyExistsException extends RuntimeException {

    public CaregiverLinkAlreadyExistsException(final long caregiverId) {
        super("Active or pending caregiver link already exists for caregiver: " + caregiverId);
    }
}
