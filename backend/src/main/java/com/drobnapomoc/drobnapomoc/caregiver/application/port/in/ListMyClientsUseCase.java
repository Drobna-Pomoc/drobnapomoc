package com.drobnapomoc.drobnapomoc.caregiver.application.port.in;

import com.drobnapomoc.drobnapomoc.caregiver.domain.CaregiverClientLink;
import com.drobnapomoc.drobnapomoc.caregiver.domain.CaregiverLinkStatus;
import org.jspecify.annotations.Nullable;

import java.util.List;

public interface ListMyClientsUseCase {

    List<CaregiverClientLink> listMyClients(long caregiverId, @Nullable CaregiverLinkStatus status);
}
