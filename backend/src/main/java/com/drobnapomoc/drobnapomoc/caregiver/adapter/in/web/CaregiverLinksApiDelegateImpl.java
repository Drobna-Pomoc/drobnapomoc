package com.drobnapomoc.drobnapomoc.caregiver.adapter.in.web;

import com.drobnapomoc.drobnapomoc.api.CaregiverLinksApiDelegate;
import com.drobnapomoc.drobnapomoc.api.model.LinkCaregiverInvitationRest;
import com.drobnapomoc.drobnapomoc.caregiver.application.port.in.AcceptCaregiverLinkThroughLinkUseCase;
import com.drobnapomoc.drobnapomoc.caregiver.application.port.in.GetLinkCaregiverInvitationUseCase;
import com.drobnapomoc.drobnapomoc.caregiver.application.port.in.RejectCaregiverLinkThroughLinkUseCase;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class CaregiverLinksApiDelegateImpl implements CaregiverLinksApiDelegate {

    private final GetLinkCaregiverInvitationUseCase getUseCase;
    private final AcceptCaregiverLinkThroughLinkUseCase acceptUseCase;
    private final RejectCaregiverLinkThroughLinkUseCase rejectUseCase;
    private final CaregiverWebMapper mapper;

    @Override
    public ResponseEntity<LinkCaregiverInvitationRest> getLinkCaregiverInvitation(
            final String token,
            final HttpServletRequest servletRequest
    ) {
        return ResponseEntity.ok(mapper.toLinkRest(getUseCase.getForLink(token)));
    }

    @Override
    public ResponseEntity<LinkCaregiverInvitationRest> acceptCaregiverLinkThroughLink(
            final String token,
            final HttpServletRequest servletRequest
    ) {
        return ResponseEntity.ok(mapper.toLinkRest(acceptUseCase.acceptThroughLink(token)));
    }

    @Override
    public ResponseEntity<LinkCaregiverInvitationRest> rejectCaregiverLinkThroughLink(
            final String token,
            final HttpServletRequest servletRequest
    ) {
        return ResponseEntity.ok(mapper.toLinkRest(rejectUseCase.rejectThroughLink(token)));
    }
}
