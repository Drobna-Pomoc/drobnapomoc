package com.drobnapomoc.drobnapomoc.caregiver.application.port.out;

import com.drobnapomoc.drobnapomoc.caregiver.domain.CaregiverSummary;

import java.util.Optional;

public interface CaregiverAccountPort {

    Optional<CaregiverSummary> findAccountById(long accountId);

    Optional<Long> findSingleActiveAccountIdByPhone(String normalizedPhone);
}
