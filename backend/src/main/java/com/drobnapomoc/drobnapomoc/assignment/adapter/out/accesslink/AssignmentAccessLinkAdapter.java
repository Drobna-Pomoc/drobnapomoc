package com.drobnapomoc.drobnapomoc.assignment.adapter.out.accesslink;

import com.drobnapomoc.drobnapomoc.accesslink.application.port.in.UseAccessLinkUseCase;
import com.drobnapomoc.drobnapomoc.accesslink.application.port.in.VerifyAccessLinkUseCase;
import com.drobnapomoc.drobnapomoc.accesslink.domain.TokenPurpose;
import com.drobnapomoc.drobnapomoc.assignment.application.port.out.AssignmentAccessLinkPort;
import com.drobnapomoc.drobnapomoc.assignment.application.port.out.AssignmentLinkGrant;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.util.Objects;
import java.util.Set;

@Component
@RequiredArgsConstructor
class AssignmentAccessLinkAdapter implements AssignmentAccessLinkPort {

    private static final Set<TokenPurpose> VIEW_PURPOSES =
            Set.of(TokenPurpose.TRACK_REQUEST, TokenPurpose.CONFIRM_WORK, TokenPurpose.CONFIRM_QUALITY);

    private final VerifyAccessLinkUseCase verifyAccessLink;
    private final UseAccessLinkUseCase useAccessLink;

    @Override
    public AssignmentLinkGrant verifyView(final String token) {
        return verify(token, VIEW_PURPOSES);
    }

    @Override
    public AssignmentLinkGrant verifyWork(final String token) {
        return verify(token, Set.of(TokenPurpose.CONFIRM_WORK));
    }

    @Override
    public AssignmentLinkGrant verifyQuality(final String token) {
        return verify(token, Set.of(TokenPurpose.CONFIRM_QUALITY));
    }

    @Override
    public void markUsed(final long tokenId) {
        useAccessLink.markUsed(tokenId);
    }

    private AssignmentLinkGrant verify(final String token, final Set<TokenPurpose> allowed) {
        final var grant = verifyAccessLink.verify(token, allowed);
        final var serviceRequestId = Objects.requireNonNull(
                grant.serviceRequestId(), "Assignment link must reference a service request");
        return new AssignmentLinkGrant(grant.tokenId(), serviceRequestId, grant.assignmentId());
    }
}
