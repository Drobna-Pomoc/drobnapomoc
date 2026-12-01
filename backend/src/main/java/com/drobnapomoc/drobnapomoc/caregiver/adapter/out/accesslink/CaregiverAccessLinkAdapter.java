package com.drobnapomoc.drobnapomoc.caregiver.adapter.out.accesslink;

import com.drobnapomoc.drobnapomoc.accesslink.application.port.in.RevokeAccessLinksUseCase;
import com.drobnapomoc.drobnapomoc.accesslink.application.port.in.UseAccessLinkUseCase;
import com.drobnapomoc.drobnapomoc.accesslink.application.port.in.VerifyAccessLinkUseCase;
import com.drobnapomoc.drobnapomoc.accesslink.domain.TokenPurpose;
import com.drobnapomoc.drobnapomoc.caregiver.application.port.out.CaregiverAccessLinkPort;
import com.drobnapomoc.drobnapomoc.caregiver.application.port.out.CaregiverLinkGrant;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.util.Objects;
import java.util.Set;

@Component
@RequiredArgsConstructor
class CaregiverAccessLinkAdapter implements CaregiverAccessLinkPort {

    private final VerifyAccessLinkUseCase verifyAccessLink;
    private final UseAccessLinkUseCase useAccessLink;
    private final RevokeAccessLinksUseCase revokeAccessLinks;

    @Override
    public CaregiverLinkGrant verifyConfirmCaregiver(final String token) {
        final var grant = verifyAccessLink.verify(token, Set.of(TokenPurpose.CONFIRM_CAREGIVER));
        final var caregiverLinkId = Objects.requireNonNull(
                grant.caregiverLinkId(), "Caregiver confirmation link must reference a caregiver link");
        return new CaregiverLinkGrant(grant.tokenId(), caregiverLinkId);
    }

    @Override
    public void markUsed(final long tokenId) {
        useAccessLink.markUsed(tokenId);
    }

    @Override
    public void revokeForCaregiverLink(final long caregiverLinkId, final Instant now) {
        revokeAccessLinks.revokeForCaregiverLink(caregiverLinkId, now);
    }
}
