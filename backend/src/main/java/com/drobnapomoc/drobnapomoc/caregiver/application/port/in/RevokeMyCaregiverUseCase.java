package com.drobnapomoc.drobnapomoc.caregiver.application.port.in;

import com.drobnapomoc.drobnapomoc.caregiver.domain.ClientCaregiverLink;

public interface RevokeMyCaregiverUseCase {

    ClientCaregiverLink revokeMyCaregiver(long accountId, long linkId);
}
