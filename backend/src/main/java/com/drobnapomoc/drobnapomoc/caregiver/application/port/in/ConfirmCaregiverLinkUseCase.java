package com.drobnapomoc.drobnapomoc.caregiver.application.port.in;

import com.drobnapomoc.drobnapomoc.caregiver.application.command.ConfirmCaregiverLinkCommand;
import com.drobnapomoc.drobnapomoc.caregiver.domain.CaregiverClientLink;

/**
 * Inbound port for confirming a pending caregiver link by ID (e.g. via an SMS access token once that module is added).
 */
public interface ConfirmCaregiverLinkUseCase {

    CaregiverClientLink confirm(ConfirmCaregiverLinkCommand command);
}
