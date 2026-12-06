package com.drobnapomoc.drobnapomoc.consent.application.port.in;

import java.time.Instant;

public interface WithdrawConsentUseCase {

    boolean withdraw(long consentId, Instant withdrawnAt);
}
