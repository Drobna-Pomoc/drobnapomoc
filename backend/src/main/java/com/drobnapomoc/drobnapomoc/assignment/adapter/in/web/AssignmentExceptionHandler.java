package com.drobnapomoc.drobnapomoc.assignment.adapter.in.web;

import com.drobnapomoc.drobnapomoc.api.AdminAssignmentsApiController;
import com.drobnapomoc.drobnapomoc.api.AssignmentsApiController;
import com.drobnapomoc.drobnapomoc.api.ContractorAssignmentsApiController;
import com.drobnapomoc.drobnapomoc.api.model.ErrorResponseRest;
import com.drobnapomoc.drobnapomoc.api.model.FieldErrorRest;
import com.drobnapomoc.drobnapomoc.assignment.domain.exception.AssignmentNotFoundException;
import com.drobnapomoc.drobnapomoc.assignment.domain.exception.AssignmentStateConflictException;
import com.drobnapomoc.drobnapomoc.assignment.domain.exception.AssignmentValidationException;
import com.drobnapomoc.drobnapomoc.shared.web.BaseModuleExceptionHandler;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

@RestControllerAdvice(assignableTypes = {
        AssignmentsApiController.class,
        ContractorAssignmentsApiController.class,
        AdminAssignmentsApiController.class
})
public class AssignmentExceptionHandler extends BaseModuleExceptionHandler {

    @Override
    protected String notFoundMessage() {
        return "Nie znaleziono zasobu.";
    }

    @ExceptionHandler(AssignmentValidationException.class)
    public ResponseEntity<ErrorResponseRest> handleValidation(final AssignmentValidationException ex) {
        return validationFailed(ex.violations().stream()
                .map(violation -> new FieldErrorRest(violation.field(), violation.message()))
                .toList());
    }

    @ExceptionHandler(AssignmentNotFoundException.class)
    public ResponseEntity<ErrorResponseRest> handleNotFound() {
        return notFound();
    }

    @ExceptionHandler(AssignmentStateConflictException.class)
    public ResponseEntity<ErrorResponseRest> handleStateConflict(final AssignmentStateConflictException ex) {
        return errorResponse(HttpStatus.CONFLICT, "ASSIGNMENT_STATE_CONFLICT", ex.userMessage());
    }
}
