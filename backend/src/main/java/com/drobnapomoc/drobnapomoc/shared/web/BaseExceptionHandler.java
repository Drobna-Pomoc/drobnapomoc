package com.drobnapomoc.drobnapomoc.shared.web;

import com.drobnapomoc.drobnapomoc.api.model.ErrorResponseRest;
import com.drobnapomoc.drobnapomoc.api.model.FieldErrorRest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

import java.util.List;

public abstract class BaseExceptionHandler {

    protected static ResponseEntity<ErrorResponseRest> errorResponse(
            final HttpStatus status,
            final String code,
            final String message
    ) {
        return ResponseEntity.status(status).body(new ErrorResponseRest(code, message));
    }

    protected static ResponseEntity<ErrorResponseRest> validationFailed(final List<FieldErrorRest> fieldErrors) {
        final var error = new ErrorResponseRest("VALIDATION_FAILED", "Dane nie przeszły walidacji.");
        error.setErrors(fieldErrors);
        return ResponseEntity.status(HttpStatus.UNPROCESSABLE_CONTENT).body(error);
    }
}
