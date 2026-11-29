package com.drobnapomoc.drobnapomoc.accesslink.adapter.in.web;

import com.drobnapomoc.drobnapomoc.api.LinksApiController;
import com.drobnapomoc.drobnapomoc.shared.web.BaseModuleExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

@RestControllerAdvice(assignableTypes = LinksApiController.class)
public class AccessLinkExceptionHandler extends BaseModuleExceptionHandler {

    @Override
    protected String notFoundMessage() {
        return "Nie znaleziono zasobu.";
    }
}
