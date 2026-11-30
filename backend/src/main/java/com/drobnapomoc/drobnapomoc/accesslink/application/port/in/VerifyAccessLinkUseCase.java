package com.drobnapomoc.drobnapomoc.accesslink.application.port.in;

import com.drobnapomoc.drobnapomoc.accesslink.domain.AccessGrant;
import com.drobnapomoc.drobnapomoc.accesslink.domain.TokenPurpose;

import java.util.Set;

public interface VerifyAccessLinkUseCase {

    AccessGrant verify(String token, Set<TokenPurpose> allowed);

    AccessGrant resolve(String token);
}
