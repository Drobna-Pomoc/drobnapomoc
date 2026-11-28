package com.drobnapomoc.drobnapomoc.shared.web;

import com.drobnapomoc.drobnapomoc.api.model.ErrorResponseRest;
import jakarta.validation.ConstraintViolationException;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.method.annotation.HandlerMethodValidationException;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

@Order(Ordered.HIGHEST_PRECEDENCE)
public abstract class BaseModuleExceptionHandler extends BaseExceptionHandler {

    protected abstract String notFoundMessage();

    protected ResponseEntity<ErrorResponseRest> notFound() {
        return errorResponse(HttpStatus.NOT_FOUND, "NOT_FOUND", notFoundMessage());
    }

    @ExceptionHandler({HandlerMethodValidationException.class, ConstraintViolationException.class})
    public ResponseEntity<ErrorResponseRest> handleInvalidPathParameter() {
        return notFound();
    }

    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    public ResponseEntity<ErrorResponseRest> handleTypeMismatch(final MethodArgumentTypeMismatchException ex) {
        if ("status".equals(ex.getName())) {
            return errorResponse(HttpStatus.BAD_REQUEST, "MALFORMED_REQUEST", "Niepoprawny parametr status.");
        }
        return notFound();
    }
}
