package com.drobnapomoc.drobnapomoc.servicerequest.application.port.out;

import java.time.Instant;
import java.util.List;

public interface ServiceRequestAccessLinkPort {

    long verifyTracking(String token);

    void revokeForRequests(List<Long> serviceRequestIds, Instant now);
}
