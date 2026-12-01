package com.drobnapomoc.drobnapomoc.accesslink.adapter.in.web;

import com.drobnapomoc.drobnapomoc.accesslink.application.port.in.VerifyAccessLinkUseCase;
import com.drobnapomoc.drobnapomoc.api.LinksApiDelegate;
import com.drobnapomoc.drobnapomoc.api.model.LinkRest;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class LinksApiDelegateImpl implements LinksApiDelegate {

    private final VerifyAccessLinkUseCase verifyUseCase;
    private final AccessLinkWebMapper mapper;

    @Override
    public ResponseEntity<LinkRest> getLink(final String token, final HttpServletRequest servletRequest) {
        return ResponseEntity.ok(mapper.toRest(verifyUseCase.resolve(token)));
    }
}
