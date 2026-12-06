package com.drobnapomoc.drobnapomoc.consent.application.port.out;

import com.drobnapomoc.drobnapomoc.consent.domain.Consent;
import com.drobnapomoc.drobnapomoc.consent.domain.ConsentFilter;
import com.drobnapomoc.drobnapomoc.consent.domain.ConsentType;
import com.drobnapomoc.drobnapomoc.consent.domain.NewConsent;
import com.drobnapomoc.drobnapomoc.shared.domain.pagination.Page;
import com.drobnapomoc.drobnapomoc.shared.domain.pagination.PageRequest;
import org.jspecify.annotations.Nullable;

import java.time.Instant;
import java.util.List;

public interface ConsentRepository {

    Consent create(NewConsent consent);

    boolean withdraw(long consentId, Instant withdrawnAt);

    List<Consent> findForAccount(long accountId, @Nullable ConsentType type);

    Page<Consent> findAll(ConsentFilter filter, PageRequest page);
}
