package com.drobnapomoc.drobnapomoc.accesslink.application.port.in;

import java.time.Instant;
import java.util.List;

public interface RevokeAccessLinksUseCase {

    void revokeForRequests(List<Long> serviceRequestIds, Instant now);

    void revokeForCaregiverLink(long caregiverLinkId, Instant now);
}
