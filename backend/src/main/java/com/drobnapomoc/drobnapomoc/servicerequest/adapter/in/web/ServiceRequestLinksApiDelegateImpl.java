package com.drobnapomoc.drobnapomoc.servicerequest.adapter.in.web;

import com.drobnapomoc.drobnapomoc.api.ServiceRequestLinksApiDelegate;
import com.drobnapomoc.drobnapomoc.api.model.LinkServiceRequestRest;
import com.drobnapomoc.drobnapomoc.servicerequest.application.port.in.GetLinkServiceRequestUseCase;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class ServiceRequestLinksApiDelegateImpl implements ServiceRequestLinksApiDelegate {

    private final GetLinkServiceRequestUseCase getUseCase;
    private final ServiceRequestWebMapper mapper;

    @Override
    public ResponseEntity<LinkServiceRequestRest> getLinkServiceRequest(
            final String token,
            final HttpServletRequest servletRequest
    ) {
        return ResponseEntity.ok(mapper.toLinkRest(getUseCase.getForLink(token)));
    }
}
