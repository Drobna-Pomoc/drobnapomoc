package com.drobnapomoc.drobnapomoc.servicerequest.adapter.out.consent;

import com.drobnapomoc.drobnapomoc.consent.application.command.RecordConsentCommand;
import com.drobnapomoc.drobnapomoc.consent.application.port.in.RecordConsentUseCase;
import com.drobnapomoc.drobnapomoc.consent.domain.ConsentSource;
import com.drobnapomoc.drobnapomoc.consent.domain.ConsentType;
import com.drobnapomoc.drobnapomoc.servicerequest.application.port.out.ServiceRequestConsentPort;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Component;

import java.time.Instant;

@Component
@RequiredArgsConstructor
class ServiceRequestConsentAdapter implements ServiceRequestConsentPort {

    private final RecordConsentUseCase recordConsentUseCase;

    @Override
    public long recordDataProcessing(final @Nullable Long accountId, final long clientId, final Instant givenAt) {
        return recordConsentUseCase.record(new RecordConsentCommand(
                ConsentType.DATA_PROCESSING,
                ConsentSource.WEB_FORM,
                accountId,
                clientId,
                null,
                givenAt
        )).id();
    }
}
