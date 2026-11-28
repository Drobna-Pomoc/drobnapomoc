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
import com.drobnapomoc.drobnapomoc.shared.web.BaseModuleExceptionHandler;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

@RestControllerAdvice(assignableTypes = {
        ContractorsApiController.class,
        AdminContractorsApiController.class
})
public class ContractorExceptionHandler extends BaseModuleExceptionHandler {

    @Override
    protected String notFoundMessage() {
        return "Nie znaleziono profilu wykonawcy.";
    }

    @ExceptionHandler(ContractorValidationException.class)
    public ResponseEntity<ErrorResponseRest> handleValidation(final ContractorValidationException ex) {
        return validationFailed(ex.violations().stream()
                .map(violation -> new FieldErrorRest(violation.field(), violation.message()))
                .toList());
    }

    @ExceptionHandler(ContractorProfileNotFoundException.class)
    public ResponseEntity<ErrorResponseRest> handleNotFound() {
        return notFound();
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
                HttpStatus.FORBIDDEN,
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
}
