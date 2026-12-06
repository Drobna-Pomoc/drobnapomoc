package com.drobnapomoc.drobnapomoc.caregiver.application.port.out;

import org.jspecify.annotations.Nullable;

public record RevokedLinkResult(boolean applied, @Nullable Long consentId) {

    public static RevokedLinkResult notApplied() {
        return new RevokedLinkResult(false, null);
    }
}
