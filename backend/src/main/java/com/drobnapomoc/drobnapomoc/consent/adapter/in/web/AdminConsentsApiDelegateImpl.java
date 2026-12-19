package com.drobnapomoc.drobnapomoc.consent.adapter.in.web;

import com.drobnapomoc.drobnapomoc.api.AdminConsentsApiDelegate;
import com.drobnapomoc.drobnapomoc.api.model.ConsentListRest;
import com.drobnapomoc.drobnapomoc.api.model.ConsentSourceRest;
import com.drobnapomoc.drobnapomoc.api.model.ConsentTypeRest;
import com.drobnapomoc.drobnapomoc.consent.application.port.in.ListAllConsentsUseCase;
import com.drobnapomoc.drobnapomoc.consent.domain.ConsentFilter;
import com.drobnapomoc.drobnapomoc.shared.web.Pagination;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class AdminConsentsApiDelegateImpl implements AdminConsentsApiDelegate {

    private final ListAllConsentsUseCase listAllConsentsUseCase;
    private final ConsentWebMapper mapper;

    @Override
    public ResponseEntity<ConsentListRest> listAllConsents(
            final @Nullable Long accountId,
            final @Nullable Long clientId,
            final @Nullable ConsentTypeRest type,
            final @Nullable ConsentSourceRest source,
            final @Nullable Integer page,
            final @Nullable Integer size,
            final HttpServletRequest servletRequest
    ) {
        final var filter = new ConsentFilter(accountId, clientId, mapper.toDomain(type), mapper.toDomain(source));
        final var result = listAllConsentsUseCase.listAll(filter, Pagination.request(page, size));
        return ResponseEntity.ok(
                new ConsentListRest(mapper.toRestConsents(result.items())).page(Pagination.pageInfo(result)));
    }
}
