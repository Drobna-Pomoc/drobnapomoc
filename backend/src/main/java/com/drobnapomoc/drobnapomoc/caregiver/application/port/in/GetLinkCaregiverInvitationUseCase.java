package com.drobnapomoc.drobnapomoc.caregiver.application.port.in;

import com.drobnapomoc.drobnapomoc.caregiver.domain.ClientCaregiverLink;

public interface GetLinkCaregiverInvitationUseCase {

    ClientCaregiverLink getForLink(String token);
}
