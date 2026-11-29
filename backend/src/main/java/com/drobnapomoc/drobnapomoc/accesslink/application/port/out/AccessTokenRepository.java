package com.drobnapomoc.drobnapomoc.accesslink.application.port.out;

import com.drobnapomoc.drobnapomoc.accesslink.domain.AccessToken;
import com.drobnapomoc.drobnapomoc.accesslink.domain.NewAccessToken;
import com.drobnapomoc.drobnapomoc.accesslink.domain.TokenPurpose;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

public interface AccessTokenRepository {

    long create(NewAccessToken token);

    Optional<AccessToken> findByHash(String tokenHash);

    /** Sets {@code used_at} only while the token is still usable at {@code now}. */
    boolean markUsed(long id, Instant now);

    /** Revokes usable non-tracking tokens of the requests. */
    void revokeForRequests(List<Long> serviceRequestIds, Instant now);

    boolean hasActive(long serviceRequestId, TokenPurpose purpose, Instant now);
}
