package com.drobnapomoc.drobnapomoc.caregiver.application.port.in;

import com.drobnapomoc.drobnapomoc.caregiver.domain.CaregiverClientLink;

/**
 * Inbound port for declining a pending caregiver link by ID (e.g. via an SMS access token once that module is added).
 */
public interface DeclineCaregiverLinkUseCase {

    CaregiverClientLink decline(long linkId);
}
