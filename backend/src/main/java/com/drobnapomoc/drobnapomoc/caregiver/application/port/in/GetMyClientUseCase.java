package com.drobnapomoc.drobnapomoc.caregiver.application.port.in;

import com.drobnapomoc.drobnapomoc.caregiver.domain.CaregiverClientLink;

public interface GetMyClientUseCase {

    CaregiverClientLink getMyClient(long caregiverId, long linkId);
}
