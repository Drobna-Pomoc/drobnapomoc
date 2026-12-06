package com.drobnapomoc.drobnapomoc.caregiver.adapter.in.web;

import com.drobnapomoc.drobnapomoc.api.CaregiversApiDelegate;
import com.drobnapomoc.drobnapomoc.api.model.CaregiverClientInputRest;
import com.drobnapomoc.drobnapomoc.api.model.CaregiverClientLinkListRest;
import com.drobnapomoc.drobnapomoc.api.model.CaregiverClientLinkRest;
import com.drobnapomoc.drobnapomoc.api.model.CaregiverLinkStatusRest;
import com.drobnapomoc.drobnapomoc.api.model.UpdateCaregiverClientInputRest;
import com.drobnapomoc.drobnapomoc.caregiver.application.port.in.GetMyClientUseCase;
import com.drobnapomoc.drobnapomoc.caregiver.application.port.in.ListMyClientsUseCase;
import com.drobnapomoc.drobnapomoc.caregiver.application.port.in.RequestCaregiverLinkUseCase;
import com.drobnapomoc.drobnapomoc.caregiver.application.port.in.RevokeMyClientLinkUseCase;
import com.drobnapomoc.drobnapomoc.caregiver.application.port.in.UpdateMyClientUseCase;
import com.drobnapomoc.drobnapomoc.shared.security.CurrentUser;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Component;

import java.util.Objects;

@Component
@RequiredArgsConstructor
public class CaregiversApiDelegateImpl implements CaregiversApiDelegate {

    private final RequestCaregiverLinkUseCase requestLinkUseCase;
    private final CurrentUser currentUser;
    private final ListMyClientsUseCase listMyClientsUseCase;
    private final GetMyClientUseCase getMyClientUseCase;
    private final UpdateMyClientUseCase updateMyClientUseCase;
    private final RevokeMyClientLinkUseCase revokeMyClientLinkUseCase;
    private final CaregiverWebMapper mapper;

    @Override
    public ResponseEntity<CaregiverClientLinkRest> requestCaregiverLink(
            final CaregiverClientInputRest input,
            final HttpServletRequest servletRequest
    ) {
        Objects.requireNonNull(input, "Dane podopiecznego nie mogą być puste");
        final var created = requestLinkUseCase.requestLink(currentUser.id(), mapper.toCommand(input));
        return ResponseEntity.status(HttpStatus.CREATED).body(mapper.toRest(created));
    }

    @Override
    public ResponseEntity<CaregiverClientLinkListRest> listMyClients(
            final @Nullable CaregiverLinkStatusRest status,
            final HttpServletRequest servletRequest
    ) {
        final var links = listMyClientsUseCase.listMyClients(currentUser.id(), mapper.toDomain(status));
        return ResponseEntity.ok(new CaregiverClientLinkListRest(mapper.toRestCaregiverLinks(links)));
    }

    @Override
    public ResponseEntity<CaregiverClientLinkRest> getMyClient(
            final Long linkId,
            final HttpServletRequest servletRequest
    ) {
        return ResponseEntity.ok(mapper.toRest(getMyClientUseCase.getMyClient(currentUser.id(), linkId)));
    }

    @Override
    public ResponseEntity<CaregiverClientLinkRest> updateMyClient(
            final Long linkId,
            final UpdateCaregiverClientInputRest input,
            final HttpServletRequest servletRequest
    ) {
        Objects.requireNonNull(input, "Dane podopiecznego nie mogą być puste");
        return ResponseEntity.ok(mapper.toRest(updateMyClientUseCase.updateMyClient(
                currentUser.id(), mapper.toUpdateCommand(linkId, input))));
    }

    @Override
    public ResponseEntity<CaregiverClientLinkRest> revokeMyClientLink(
            final Long linkId,
            final HttpServletRequest servletRequest
    ) {
        return ResponseEntity.ok(mapper.toRest(revokeMyClientLinkUseCase.revokeMyClientLink(currentUser.id(), linkId)));
    }
}
