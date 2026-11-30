package com.drobnapomoc.drobnapomoc.caregiver.adapter.in.web;

import com.drobnapomoc.drobnapomoc.api.CaregiverLinksApiController;
import com.drobnapomoc.drobnapomoc.api.CaregiversApiController;
import com.drobnapomoc.drobnapomoc.api.ClientCaregiversApiController;
import com.drobnapomoc.drobnapomoc.api.model.ErrorResponseRest;
import com.drobnapomoc.drobnapomoc.caregiver.domain.exception.CaregiverLinkAlreadyExistsException;
import com.drobnapomoc.drobnapomoc.caregiver.domain.exception.CaregiverLinkNotFoundException;
import com.drobnapomoc.drobnapomoc.caregiver.domain.exception.CaregiverLinkStateConflictException;
import com.drobnapomoc.drobnapomoc.shared.web.BaseModuleExceptionHandler;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

@RestControllerAdvice(assignableTypes = {
        CaregiversApiController.class,
        ClientCaregiversApiController.class,
        CaregiverLinksApiController.class
})
public class CaregiverExceptionHandler extends BaseModuleExceptionHandler {

    @Override
    protected String notFoundMessage() {
        return "Nie znaleziono powiązania opiekuna.";
    }

    @ExceptionHandler(CaregiverLinkNotFoundException.class)
    public ResponseEntity<ErrorResponseRest> handleNotFound() {
        return notFound();
    }

    @ExceptionHandler(CaregiverLinkAlreadyExistsException.class)
    public ResponseEntity<ErrorResponseRest> handleAlreadyExists() {
        return errorResponse(
                HttpStatus.CONFLICT,
                "CAREGIVER_LINK_ALREADY_EXISTS",
                "Powiązanie z podopiecznym o tym numerze telefonu już istnieje lub oczekuje na zgodę."
        );
    }

    @ExceptionHandler(CaregiverLinkStateConflictException.class)
    public ResponseEntity<ErrorResponseRest> handleStateConflict(final CaregiverLinkStateConflictException ex) {
        return errorResponse(HttpStatus.CONFLICT, "CAREGIVER_LINK_STATE_CONFLICT", ex.userMessage());
    }
}
