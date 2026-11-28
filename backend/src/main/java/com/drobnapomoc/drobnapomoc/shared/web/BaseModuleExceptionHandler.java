package com.drobnapomoc.drobnapomoc.shared.web;

import com.drobnapomoc.drobnapomoc.api.model.ErrorResponseRest;
import com.drobnapomoc.drobnapomoc.api.model.FieldErrorRest;
import com.drobnapomoc.drobnapomoc.shared.domain.exception.DomainValidationException;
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

    @ExceptionHandler(DomainValidationException.class)
    public ResponseEntity<ErrorResponseRest> handleValidation(final DomainValidationException ex) {
        return validationFailed(ex.violations().stream()
                .map(violation -> new FieldErrorRest(violation.field(), violation.message()))
                .toList());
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
