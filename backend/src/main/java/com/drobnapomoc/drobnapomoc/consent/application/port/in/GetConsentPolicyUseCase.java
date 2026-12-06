package com.drobnapomoc.drobnapomoc.consent.application.port.in;

import com.drobnapomoc.drobnapomoc.consent.domain.ConsentPolicy;

public interface GetConsentPolicyUseCase {

    ConsentPolicy getPolicy();
}
