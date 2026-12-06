package com.drobnapomoc.drobnapomoc.caregiver.application.port.in;

import com.drobnapomoc.drobnapomoc.caregiver.application.command.UpdateCaregiverClientCommand;
import com.drobnapomoc.drobnapomoc.caregiver.domain.CaregiverClientLink;

public interface UpdateMyClientUseCase {

    CaregiverClientLink updateMyClient(long caregiverId, UpdateCaregiverClientCommand command);
}
