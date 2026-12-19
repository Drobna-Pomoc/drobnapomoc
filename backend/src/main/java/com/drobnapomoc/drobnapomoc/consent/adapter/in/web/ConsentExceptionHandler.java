package com.drobnapomoc.drobnapomoc.consent.adapter.in.web;

import com.drobnapomoc.drobnapomoc.api.AdminConsentsApiController;
import com.drobnapomoc.drobnapomoc.api.ConsentsApiController;
import com.drobnapomoc.drobnapomoc.shared.web.BaseModuleExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

@RestControllerAdvice(assignableTypes = {
        ConsentsApiController.class,
        AdminConsentsApiController.class
})
public class ConsentExceptionHandler extends BaseModuleExceptionHandler {

    @Override
    protected String notFoundMessage() {
        return "Nie znaleziono zgody.";
    }
}
