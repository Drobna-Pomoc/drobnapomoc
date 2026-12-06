package com.drobnapomoc.drobnapomoc.consent.application.service;

import com.drobnapomoc.drobnapomoc.consent.application.ConsentProperties;
import com.drobnapomoc.drobnapomoc.consent.application.command.RecordConsentCommand;
import com.drobnapomoc.drobnapomoc.consent.application.port.in.GetConsentPolicyUseCase;
import com.drobnapomoc.drobnapomoc.consent.application.port.in.ListAllConsentsUseCase;
import com.drobnapomoc.drobnapomoc.consent.application.port.in.ListMyConsentsUseCase;
import com.drobnapomoc.drobnapomoc.consent.application.port.in.RecordConsentUseCase;
import com.drobnapomoc.drobnapomoc.consent.application.port.in.WithdrawConsentUseCase;
import com.drobnapomoc.drobnapomoc.consent.application.port.out.ConsentRepository;
import com.drobnapomoc.drobnapomoc.consent.domain.Consent;
import com.drobnapomoc.drobnapomoc.consent.domain.ConsentFilter;
import com.drobnapomoc.drobnapomoc.consent.domain.ConsentPolicy;
import com.drobnapomoc.drobnapomoc.consent.domain.ConsentType;
import com.drobnapomoc.drobnapomoc.consent.domain.NewConsent;
import com.drobnapomoc.drobnapomoc.shared.domain.pagination.Page;
import com.drobnapomoc.drobnapomoc.shared.domain.pagination.PageRequest;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.Instant;
import java.util.List;

@Service
@RequiredArgsConstructor
class ConsentService implements
        RecordConsentUseCase,
        WithdrawConsentUseCase,
        GetConsentPolicyUseCase,
        ListMyConsentsUseCase,
        ListAllConsentsUseCase {

    private final ConsentRepository repository;
    private final ConsentProperties properties;
    private final Clock clock;

    @Override
    @Transactional
    public Consent record(final RecordConsentCommand command) {
        final var givenAt = command.givenAt() != null ? command.givenAt() : clock.instant();
        return repository.create(new NewConsent(
                command.type(),
                command.source(),
                command.accountId(),
                command.clientId(),
                command.recordedBy(),
                properties.policyVersion(),
                givenAt
        ));
    }

    @Override
    @Transactional
    public boolean withdraw(final long consentId, final Instant withdrawnAt) {
        return repository.withdraw(consentId, withdrawnAt);
    }

    @Override
    public ConsentPolicy getPolicy() {
        return properties.toPolicy();
    }

    @Override
    @Transactional(readOnly = true)
    public List<Consent> listMine(final long accountId, final @Nullable ConsentType type) {
        return repository.findForAccount(accountId, type);
    }

    @Override
    @Transactional(readOnly = true)
    public Page<Consent> listAll(final ConsentFilter filter, final PageRequest page) {
        return repository.findAll(filter, page);
    }
}
