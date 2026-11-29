package com.drobnapomoc.drobnapomoc.servicerequest.application.port.out;

import java.time.Instant;
import java.util.List;

public interface ServiceRequestAccessLinkPort {

    /** Verifies a usable {@code TRACK_REQUEST} link and returns its service request id. */
    long verifyTracking(String token);

    /** Revokes the decision links of closed requests; tracking links stay readable. */
    void revokeForRequests(List<Long> serviceRequestIds, Instant now);
}
