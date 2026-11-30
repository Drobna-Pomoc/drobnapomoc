package com.drobnapomoc.drobnapomoc.caregiver.application.port.out;

import java.time.Instant;

public interface CaregiverAccessLinkPort {

    CaregiverLinkGrant verifyConfirmCaregiver(String token);

    void markUsed(long tokenId);

    void revokeForCaregiverLink(long caregiverLinkId, Instant now);
}
