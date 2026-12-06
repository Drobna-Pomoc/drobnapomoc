package com.drobnapomoc.drobnapomoc.auth.adapter.out.consent;

import com.drobnapomoc.drobnapomoc.auth.application.port.out.AuthConsentPort;
import com.drobnapomoc.drobnapomoc.consent.application.command.RecordConsentCommand;
import com.drobnapomoc.drobnapomoc.consent.application.port.in.RecordConsentUseCase;
import com.drobnapomoc.drobnapomoc.consent.domain.ConsentSource;
import com.drobnapomoc.drobnapomoc.consent.domain.ConsentType;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
class AuthConsentAdapter implements AuthConsentPort {

    private final RecordConsentUseCase recordConsent;

    @Override
    public void recordAccountRegistration(final long accountId) {
        recordConsent.record(new RecordConsentCommand(
                ConsentType.DATA_PROCESSING,
                ConsentSource.ACCOUNT_REGISTRATION,
                accountId,
                null,
                null,
                null
        ));
    }
}
