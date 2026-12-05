package com.drobnapomoc.drobnapomoc.caregiver.application.port.in;

import com.drobnapomoc.drobnapomoc.caregiver.domain.ClientCaregiverLink;

public interface AcceptCaregiverLinkUseCase {

    ClientCaregiverLink acceptCaregiverLink(long accountId, long linkId);
}
