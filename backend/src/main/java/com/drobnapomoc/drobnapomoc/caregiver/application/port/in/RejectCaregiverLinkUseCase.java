package com.drobnapomoc.drobnapomoc.caregiver.application.port.in;

import com.drobnapomoc.drobnapomoc.caregiver.domain.ClientCaregiverLink;

public interface RejectCaregiverLinkUseCase {

    ClientCaregiverLink rejectCaregiverLink(long accountId, long linkId);
}
