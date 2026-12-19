package com.drobnapomoc.drobnapomoc.consent.application.port.in;

import com.drobnapomoc.drobnapomoc.consent.domain.Consent;
import com.drobnapomoc.drobnapomoc.consent.domain.ConsentType;
import org.jspecify.annotations.Nullable;

import java.util.List;

public interface ListMyConsentsUseCase {

    List<Consent> listMine(long accountId, @Nullable ConsentType type);
}
