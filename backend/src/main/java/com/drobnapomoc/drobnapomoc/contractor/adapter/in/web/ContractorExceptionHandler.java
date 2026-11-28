package com.drobnapomoc.drobnapomoc.contractor.adapter.in.web;

import com.drobnapomoc.drobnapomoc.api.AdminContractorsApiController;
import com.drobnapomoc.drobnapomoc.api.ContractorsApiController;
import com.drobnapomoc.drobnapomoc.api.model.ErrorResponseRest;
import com.drobnapomoc.drobnapomoc.api.model.FieldErrorRest;
import com.drobnapomoc.drobnapomoc.contractor.domain.exception.ContractorApplicationAlreadyExistsException;
import com.drobnapomoc.drobnapomoc.contractor.domain.exception.ContractorProfileNotApprovedException;
import com.drobnapomoc.drobnapomoc.contractor.domain.exception.ContractorProfileNotFoundException;
import com.drobnapomoc.drobnapomoc.contractor.domain.exception.ContractorValidationException;
import com.drobnapomoc.drobnapomoc.contractor.domain.exception.InvalidVerificationTransitionException;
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
        ContractorsApiController.class,
        AdminContractorsApiController.class
})
public class ContractorExceptionHandler {

    private static final String NOT_FOUND_MESSAGE = "Nie znaleziono profilu wykonawcy.";

    @ExceptionHandler(ContractorValidationException.class)
    public ResponseEntity<ErrorResponseRest> handleValidation(final ContractorValidationException ex) {
        final var error = new ErrorResponseRest("VALIDATION_FAILED", "Dane nie przeszły walidacji.");
        error.setErrors(ex.violations().stream()
                .map(violation -> new FieldErrorRest(violation.field(), violation.message()))
                .toList());
        return ResponseEntity.status(HttpStatus.UNPROCESSABLE_CONTENT).body(error);
    }

    @ExceptionHandler({
            ContractorProfileNotFoundException.class,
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

    @ExceptionHandler(ContractorApplicationAlreadyExistsException.class)
    public ResponseEntity<ErrorResponseRest> handleApplicationAlreadyExists() {
        return errorResponse(
                HttpStatus.CONFLICT,
                "CONTRACTOR_APPLICATION_ALREADY_EXISTS",
                "Wniosek o status wykonawcy został już złożony."
        );
    }

    @ExceptionHandler(ContractorProfileNotApprovedException.class)
    public ResponseEntity<ErrorResponseRest> handleNotApproved() {
        return errorResponse(
                HttpStatus.CONFLICT,
                "CONTRACTOR_NOT_APPROVED",
                "Profil wykonawcy nie jest zatwierdzony."
        );
    }

    @ExceptionHandler(InvalidVerificationTransitionException.class)
    public ResponseEntity<ErrorResponseRest> handleInvalidTransition() {
        return errorResponse(
                HttpStatus.CONFLICT,
                "INVALID_VERIFICATION_TRANSITION",
                "Niedozwolona zmiana statusu weryfikacji wykonawcy."
        );
    }

    private static ResponseEntity<ErrorResponseRest> errorResponse(
            final HttpStatus status,
            final String code,
            final String message
    ) {
        return ResponseEntity.status(status).body(new ErrorResponseRest(code, message));
    }
}
