package com.drobnapomoc.drobnapomoc.caregiver.adapter.out.auth;

import com.drobnapomoc.drobnapomoc.auth.application.port.in.AccountLookupUseCase;
import com.drobnapomoc.drobnapomoc.caregiver.application.port.out.CaregiverAccountPort;
import com.drobnapomoc.drobnapomoc.caregiver.domain.CaregiverSummary;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.util.Optional;

@Component
@RequiredArgsConstructor
class CaregiverAccountAdapter implements CaregiverAccountPort {

    private final AccountLookupUseCase accountLookup;

    @Override
    public Optional<CaregiverSummary> findAccountById(final long accountId) {
        return accountLookup.findById(accountId)
                .map(dto -> new CaregiverSummary(dto.id(), dto.firstName(), dto.lastName(), dto.phone()));
    }

    @Override
    public Optional<Long> findSingleActiveAccountIdByPhone(final String normalizedPhone) {
        return accountLookup.findSingleActiveAccountIdByPhone(normalizedPhone);
    }
}
