package com.drobnapomoc.drobnapomoc.assignment.adapter.in.web;

import com.drobnapomoc.drobnapomoc.api.AdminAssignmentsApiController;
import com.drobnapomoc.drobnapomoc.api.AssignmentsApiController;
import com.drobnapomoc.drobnapomoc.api.ContractorAssignmentsApiController;
import com.drobnapomoc.drobnapomoc.api.model.ErrorResponseRest;
import com.drobnapomoc.drobnapomoc.api.model.FieldErrorRest;
import com.drobnapomoc.drobnapomoc.assignment.domain.exception.AssignmentNotFoundException;
import com.drobnapomoc.drobnapomoc.assignment.domain.exception.AssignmentStateConflictException;
import com.drobnapomoc.drobnapomoc.assignment.domain.exception.AssignmentValidationException;
import jakarta.validation.ConstraintViolationException;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.HandlerMethodValidationException;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

@Order(Ordered.HIGHEST_PRECEDENCE)
@RestControllerAdvice(assignableTypes = {
        AssignmentsApiController.class,
        ContractorAssignmentsApiController.class,
        AdminAssignmentsApiController.class
})
public class AssignmentExceptionHandler {

    private static final String NOT_FOUND_MESSAGE = "Nie znaleziono zasobu.";

    @ExceptionHandler(AssignmentValidationException.class)
    public ResponseEntity<ErrorResponseRest> handleValidation(final AssignmentValidationException ex) {
        final var error = new ErrorResponseRest("VALIDATION_FAILED", "Dane nie przeszły walidacji.");
        error.setErrors(ex.violations().stream()
                .map(violation -> new FieldErrorRest(violation.field(), violation.message()))
                .toList());
        return ResponseEntity.status(HttpStatus.UNPROCESSABLE_CONTENT).body(error);
    }

    @ExceptionHandler({
            AssignmentNotFoundException.class,
            HandlerMethodValidationException.class,
            ConstraintViolationException.class
    })
    public ResponseEntity<ErrorResponseRest> handleNotFound() {
        return errorResponse(HttpStatus.NOT_FOUND, "NOT_FOUND", NOT_FOUND_MESSAGE);
    }

    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    public ResponseEntity<ErrorResponseRest> handleTypeMismatch(final MethodArgumentTypeMismatchException ex) {
        if ("status".equals(ex.getName())) {
            return errorResponse(HttpStatus.BAD_REQUEST, "MALFORMED_REQUEST", "Niepoprawny parametr status.");
        }
        return errorResponse(HttpStatus.NOT_FOUND, "NOT_FOUND", NOT_FOUND_MESSAGE);
    }

    @ExceptionHandler(AssignmentStateConflictException.class)
    public ResponseEntity<ErrorResponseRest> handleStateConflict(final AssignmentStateConflictException ex) {
        return errorResponse(HttpStatus.CONFLICT, "ASSIGNMENT_STATE_CONFLICT", ex.userMessage());
    }

    private static ResponseEntity<ErrorResponseRest> errorResponse(
            final HttpStatus status,
            final String code,
            final String message
    ) {
        return ResponseEntity.status(status).body(new ErrorResponseRest(code, message));
    }
}
