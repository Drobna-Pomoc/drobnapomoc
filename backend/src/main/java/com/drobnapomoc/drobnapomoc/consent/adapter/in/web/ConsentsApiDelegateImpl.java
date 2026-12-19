package com.drobnapomoc.drobnapomoc.consent.adapter.in.web;

import com.drobnapomoc.drobnapomoc.api.ConsentsApiDelegate;
import com.drobnapomoc.drobnapomoc.api.model.ConsentListRest;
import com.drobnapomoc.drobnapomoc.api.model.ConsentPolicyRest;
import com.drobnapomoc.drobnapomoc.api.model.ConsentTypeRest;
import com.drobnapomoc.drobnapomoc.consent.application.port.in.GetConsentPolicyUseCase;
import com.drobnapomoc.drobnapomoc.consent.application.port.in.ListMyConsentsUseCase;
import com.drobnapomoc.drobnapomoc.shared.security.CurrentUser;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class ConsentsApiDelegateImpl implements ConsentsApiDelegate {

    private final GetConsentPolicyUseCase getPolicyUseCase;
    private final ListMyConsentsUseCase listMyConsentsUseCase;
    private final ConsentWebMapper mapper;
    private final CurrentUser currentUser;

    @Override
    public ResponseEntity<ConsentPolicyRest> getConsentPolicy(final HttpServletRequest servletRequest) {
        return ResponseEntity.ok(mapper.toRest(getPolicyUseCase.getPolicy()));
    }

    @Override
    public ResponseEntity<ConsentListRest> listMyConsents(
            final @Nullable ConsentTypeRest type,
            final HttpServletRequest servletRequest
    ) {
        final var consents = listMyConsentsUseCase.listMine(currentUser.id(), mapper.toDomain(type));
        return ResponseEntity.ok(new ConsentListRest(mapper.toRestConsents(consents)));
    }
}
