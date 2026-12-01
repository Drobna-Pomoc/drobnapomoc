package com.drobnapomoc.drobnapomoc.caregiver.application.port.in;

import com.drobnapomoc.drobnapomoc.caregiver.application.command.RequestCaregiverLinkCommand;
import com.drobnapomoc.drobnapomoc.caregiver.domain.CaregiverClientLink;

public interface RequestCaregiverLinkUseCase {

    CaregiverClientLink requestLink(RequestCaregiverLinkCommand command);
}
