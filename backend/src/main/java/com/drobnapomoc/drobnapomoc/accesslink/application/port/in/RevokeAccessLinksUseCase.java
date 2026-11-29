package com.drobnapomoc.drobnapomoc.accesslink.application.port.in;

import java.time.Instant;
import java.util.List;

public interface RevokeAccessLinksUseCase {

    /** Revokes the usable links of the requests, except read-only tracking links. */
    void revokeForRequests(List<Long> serviceRequestIds, Instant now);
}
