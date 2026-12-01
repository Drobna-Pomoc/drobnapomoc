package com.drobnapomoc.drobnapomoc.assignment.adapter.in.web;

import com.drobnapomoc.drobnapomoc.api.AdminAssignmentsApiController;
import com.drobnapomoc.drobnapomoc.api.AssignmentLinksApiController;
import com.drobnapomoc.drobnapomoc.api.AssignmentsApiController;
import com.drobnapomoc.drobnapomoc.api.ContractorAssignmentsApiController;
import com.drobnapomoc.drobnapomoc.api.model.ErrorResponseRest;
import com.drobnapomoc.drobnapomoc.assignment.domain.exception.AssignmentNotFoundException;
import com.drobnapomoc.drobnapomoc.assignment.domain.exception.AssignmentStateConflictException;
import com.drobnapomoc.drobnapomoc.shared.web.BaseModuleExceptionHandler;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

@RestControllerAdvice(assignableTypes = {
        AssignmentsApiController.class,
        ContractorAssignmentsApiController.class,
        AdminAssignmentsApiController.class,
        AssignmentLinksApiController.class
})
public class AssignmentExceptionHandler extends BaseModuleExceptionHandler {

    @Override
    protected String notFoundMessage() {
        return "Nie znaleziono zasobu.";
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
