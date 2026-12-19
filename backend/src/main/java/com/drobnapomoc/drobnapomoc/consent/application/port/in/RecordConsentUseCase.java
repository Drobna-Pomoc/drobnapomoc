package com.drobnapomoc.drobnapomoc.consent.application.port.in;

import com.drobnapomoc.drobnapomoc.consent.application.command.RecordConsentCommand;
import com.drobnapomoc.drobnapomoc.consent.domain.Consent;

public interface RecordConsentUseCase {

    Consent record(RecordConsentCommand command);
}
