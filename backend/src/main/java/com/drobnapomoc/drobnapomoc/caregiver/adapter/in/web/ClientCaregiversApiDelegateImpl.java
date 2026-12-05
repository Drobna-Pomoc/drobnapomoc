package com.drobnapomoc.drobnapomoc.caregiver.adapter.in.web;

import com.drobnapomoc.drobnapomoc.api.ClientCaregiversApiDelegate;
import com.drobnapomoc.drobnapomoc.api.model.CaregiverLinkStatusRest;
import com.drobnapomoc.drobnapomoc.api.model.ClientCaregiverLinkListRest;
import com.drobnapomoc.drobnapomoc.api.model.ClientCaregiverLinkRest;
import com.drobnapomoc.drobnapomoc.caregiver.application.port.in.AcceptCaregiverLinkUseCase;
import com.drobnapomoc.drobnapomoc.caregiver.application.port.in.ListMyCaregiversUseCase;
import com.drobnapomoc.drobnapomoc.caregiver.application.port.in.RejectCaregiverLinkUseCase;
import com.drobnapomoc.drobnapomoc.caregiver.application.port.in.RevokeMyCaregiverUseCase;
import com.drobnapomoc.drobnapomoc.shared.security.CurrentUser;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class ClientCaregiversApiDelegateImpl implements ClientCaregiversApiDelegate {

    private final ListMyCaregiversUseCase listMyCaregiversUseCase;
    private final CurrentUser currentUser;
    private final AcceptCaregiverLinkUseCase acceptCaregiverLinkUseCase;
    private final RejectCaregiverLinkUseCase rejectCaregiverLinkUseCase;
    private final RevokeMyCaregiverUseCase revokeMyCaregiverUseCase;
    private final CaregiverWebMapper mapper;

    @Override
    public ResponseEntity<ClientCaregiverLinkListRest> listMyCaregivers(
            final @Nullable CaregiverLinkStatusRest status,
            final HttpServletRequest servletRequest
    ) {
        final var links = listMyCaregiversUseCase.listMyCaregivers(currentUser.id(), mapper.toDomain(status));
        return ResponseEntity.ok(new ClientCaregiverLinkListRest(mapper.toRestClientLinks(links)));
    }

    @Override
    public ResponseEntity<ClientCaregiverLinkRest> acceptCaregiverLink(
            final Long linkId,
            final HttpServletRequest servletRequest
    ) {
        return ResponseEntity.ok(mapper.toRest(acceptCaregiverLinkUseCase.acceptCaregiverLink(currentUser.id(), linkId)));
    }

    @Override
    public ResponseEntity<ClientCaregiverLinkRest> rejectCaregiverLink(
            final Long linkId,
            final HttpServletRequest servletRequest
    ) {
        return ResponseEntity.ok(mapper.toRest(rejectCaregiverLinkUseCase.rejectCaregiverLink(currentUser.id(), linkId)));
    }

    @Override
    public ResponseEntity<ClientCaregiverLinkRest> revokeMyCaregiver(
            final Long linkId,
            final HttpServletRequest servletRequest
    ) {
        return ResponseEntity.ok(mapper.toRest(revokeMyCaregiverUseCase.revokeMyCaregiver(currentUser.id(), linkId)));
    }
}
