package com.drobnapomoc.drobnapomoc.caregiver.application.port.in;

import com.drobnapomoc.drobnapomoc.caregiver.domain.CaregiverClientLink;

public interface RevokeMyClientLinkUseCase {

    CaregiverClientLink revokeMyClientLink(long caregiverId, long linkId);
}
