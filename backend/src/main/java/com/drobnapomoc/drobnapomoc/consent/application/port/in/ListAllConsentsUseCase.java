package com.drobnapomoc.drobnapomoc.consent.application.port.in;

import com.drobnapomoc.drobnapomoc.consent.domain.Consent;
import com.drobnapomoc.drobnapomoc.consent.domain.ConsentFilter;
import com.drobnapomoc.drobnapomoc.shared.domain.pagination.Page;
import com.drobnapomoc.drobnapomoc.shared.domain.pagination.PageRequest;

public interface ListAllConsentsUseCase {

    Page<Consent> listAll(ConsentFilter filter, PageRequest page);
}
