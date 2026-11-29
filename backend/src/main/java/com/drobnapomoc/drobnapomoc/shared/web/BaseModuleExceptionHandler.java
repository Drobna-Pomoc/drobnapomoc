package com.drobnapomoc.drobnapomoc.shared.web;

import com.drobnapomoc.drobnapomoc.api.model.ErrorResponseRest;
import com.drobnapomoc.drobnapomoc.api.model.FieldErrorRest;
import com.drobnapomoc.drobnapomoc.shared.domain.exception.DomainValidationException;
import jakarta.validation.ConstraintViolationException;
import jakarta.validation.Path;
import org.jspecify.annotations.Nullable;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.method.annotation.HandlerMethodValidationException;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

import java.util.Objects;

/**
 * Base for module advices scoped to their controllers. An invalid path or query parameter (wrong type, out of range)
 * is a malformed request (400); 404 is only for resources that do not exist. The order is inherited, so module
 * advices run before {@link GlobalExceptionHandler}.
 */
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

    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    public ResponseEntity<ErrorResponseRest> handleTypeMismatch(final MethodArgumentTypeMismatchException ex) {
        return malformedParameter(ex.getName());
    }

    @ExceptionHandler(HandlerMethodValidationException.class)
    public ResponseEntity<ErrorResponseRest> handleInvalidParameter(final HandlerMethodValidationException ex) {
        return malformedParameter(ex.getParameterValidationResults().stream()
                .map(result -> result.getMethodParameter().getParameterName())
                .filter(Objects::nonNull)
                .findFirst()
                .orElse(null));
    }

    @ExceptionHandler(ConstraintViolationException.class)
    public ResponseEntity<ErrorResponseRest> handleConstraintViolation(final ConstraintViolationException ex) {
        return malformedParameter(ex.getConstraintViolations().stream()
                .map(violation -> lastNodeName(violation.getPropertyPath()))
                .filter(Objects::nonNull)
                .findFirst()
                .orElse(null));
    }

    private static @Nullable String lastNodeName(final Path path) {
        String name = null;
        for (final var node : path) {
            name = node.getName();
        }
        return name;
    }

    private static ResponseEntity<ErrorResponseRest> malformedParameter(final @Nullable String name) {
        final var message = name != null ? "Niepoprawny parametr " + name + "." : "Niepoprawny parametr żądania.";
        return errorResponse(HttpStatus.BAD_REQUEST, "MALFORMED_REQUEST", message);
    }
}
