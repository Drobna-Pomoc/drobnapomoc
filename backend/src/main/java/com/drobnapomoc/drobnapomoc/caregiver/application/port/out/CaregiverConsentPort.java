package com.drobnapomoc.drobnapomoc.caregiver.application.port.out;

import com.drobnapomoc.drobnapomoc.caregiver.domain.ConsentSource;
import org.jspecify.annotations.Nullable;

import java.time.Instant;

public interface CaregiverConsentPort {

    long recordCaregiverRepresentation(
            @Nullable Long accountId,
            long clientId,
            ConsentSource source,
            @Nullable Long recordedBy,
            Instant givenAt
    );

    void withdraw(long consentId, Instant withdrawnAt);
}
