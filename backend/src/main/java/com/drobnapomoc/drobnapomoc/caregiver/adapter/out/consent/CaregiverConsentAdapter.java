package com.drobnapomoc.drobnapomoc.caregiver.adapter.out.consent;

import com.drobnapomoc.drobnapomoc.caregiver.application.port.out.CaregiverConsentPort;
import com.drobnapomoc.drobnapomoc.caregiver.domain.ConsentSource;
import com.drobnapomoc.drobnapomoc.consent.application.command.RecordConsentCommand;
import com.drobnapomoc.drobnapomoc.consent.application.port.in.RecordConsentUseCase;
import com.drobnapomoc.drobnapomoc.consent.application.port.in.WithdrawConsentUseCase;
import com.drobnapomoc.drobnapomoc.consent.domain.ConsentType;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Component;

import java.time.Instant;

@Component
@RequiredArgsConstructor
class CaregiverConsentAdapter implements CaregiverConsentPort {

    private final RecordConsentUseCase recordConsentUseCase;
    private final WithdrawConsentUseCase withdrawConsentUseCase;

    @Override
    public long recordCaregiverRepresentation(
            final @Nullable Long accountId,
            final long clientId,
            final ConsentSource source,
            final @Nullable Long recordedBy,
            final Instant givenAt
    ) {
        return recordConsentUseCase.record(new RecordConsentCommand(
                ConsentType.CAREGIVER_REPRESENTATION,
                com.drobnapomoc.drobnapomoc.consent.domain.ConsentSource.valueOf(source.name()),
                accountId,
                clientId,
                recordedBy,
                givenAt
        )).id();
    }

    @Override
    public void withdraw(final long consentId, final Instant withdrawnAt) {
        withdrawConsentUseCase.withdraw(consentId, withdrawnAt);
    }
}
