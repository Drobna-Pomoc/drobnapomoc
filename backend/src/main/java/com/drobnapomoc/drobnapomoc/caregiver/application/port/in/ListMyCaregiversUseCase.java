package com.drobnapomoc.drobnapomoc.caregiver.application.port.in;

import com.drobnapomoc.drobnapomoc.caregiver.domain.CaregiverLinkStatus;
import com.drobnapomoc.drobnapomoc.caregiver.domain.ClientCaregiverLink;
import org.jspecify.annotations.Nullable;

import java.util.List;

public interface ListMyCaregiversUseCase {

    List<ClientCaregiverLink> listMyCaregivers(@Nullable CaregiverLinkStatus status);
}
