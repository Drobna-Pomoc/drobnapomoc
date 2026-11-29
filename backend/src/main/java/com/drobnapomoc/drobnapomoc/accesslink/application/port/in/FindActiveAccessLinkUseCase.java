package com.drobnapomoc.drobnapomoc.accesslink.application.port.in;

import com.drobnapomoc.drobnapomoc.accesslink.domain.TokenPurpose;

public interface FindActiveAccessLinkUseCase {

    boolean hasActive(long serviceRequestId, TokenPurpose purpose);
}
