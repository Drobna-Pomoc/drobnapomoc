package com.drobnapomoc.drobnapomoc.servicerequest.adapter.out.accesslink;

import com.drobnapomoc.drobnapomoc.accesslink.application.port.in.RevokeAccessLinksUseCase;
import com.drobnapomoc.drobnapomoc.accesslink.application.port.in.VerifyAccessLinkUseCase;
import com.drobnapomoc.drobnapomoc.accesslink.domain.TokenPurpose;
import com.drobnapomoc.drobnapomoc.servicerequest.application.port.out.ServiceRequestAccessLinkPort;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.util.List;
import java.util.Objects;
import java.util.Set;

@Component
@RequiredArgsConstructor
class ServiceRequestAccessLinkAdapter implements ServiceRequestAccessLinkPort {

    private final VerifyAccessLinkUseCase verifyAccessLink;
    private final RevokeAccessLinksUseCase revokeAccessLinks;

    @Override
    public long verifyTracking(final String token) {
        final var grant = verifyAccessLink.verify(token, Set.of(TokenPurpose.TRACK_REQUEST));
        return Objects.requireNonNull(grant.serviceRequestId(), "Tracking link must reference a service request");
    }

    @Override
    public void revokeForRequests(final List<Long> serviceRequestIds, final Instant now) {
        revokeAccessLinks.revokeForRequests(serviceRequestIds, now);
    }
}
