package com.drobnapomoc.drobnapomoc.accesslink.application.port.in;

import com.drobnapomoc.drobnapomoc.accesslink.domain.AccessGrant;
import com.drobnapomoc.drobnapomoc.accesslink.domain.TokenPurpose;

import java.util.Set;

public interface VerifyAccessLinkUseCase {

    /**
     * Returns the grant of a usable link whose purpose is one of {@code allowed}.
     *
     * @throws com.drobnapomoc.drobnapomoc.shared.domain.exception.AccessLinkNotFoundException unknown token or
     *         purpose not allowed
     * @throws com.drobnapomoc.drobnapomoc.shared.domain.exception.AccessLinkExpiredException expired, used or revoked
     */
    AccessGrant verify(String token, Set<TokenPurpose> allowed);

    /** Like {@link #verify} with every purpose allowed. */
    AccessGrant resolve(String token);
}
