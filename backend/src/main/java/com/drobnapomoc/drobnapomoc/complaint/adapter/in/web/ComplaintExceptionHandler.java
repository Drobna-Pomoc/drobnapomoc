package com.drobnapomoc.drobnapomoc.complaint.adapter.in.web;

import com.drobnapomoc.drobnapomoc.api.AdminComplaintsApiController;
import com.drobnapomoc.drobnapomoc.api.ComplaintsApiController;
import com.drobnapomoc.drobnapomoc.api.ContractorComplaintsApiController;
import com.drobnapomoc.drobnapomoc.api.model.ErrorResponseRest;
import com.drobnapomoc.drobnapomoc.complaint.domain.exception.ComplaintNotFoundException;
import com.drobnapomoc.drobnapomoc.complaint.domain.exception.ComplaintStateConflictException;
import com.drobnapomoc.drobnapomoc.shared.web.BaseModuleExceptionHandler;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

@RestControllerAdvice(assignableTypes = {
        ComplaintsApiController.class,
        ContractorComplaintsApiController.class,
        AdminComplaintsApiController.class
})
public class ComplaintExceptionHandler extends BaseModuleExceptionHandler {

    @Override
    protected String notFoundMessage() {
        return "Nie znaleziono reklamacji.";
    }

    @ExceptionHandler(ComplaintNotFoundException.class)
    public ResponseEntity<ErrorResponseRest> handleNotFound() {
        return notFound();
    }

    @ExceptionHandler(ComplaintStateConflictException.class)
    public ResponseEntity<ErrorResponseRest> handleStateConflict(final ComplaintStateConflictException ex) {
        return errorResponse(HttpStatus.CONFLICT, "COMPLAINT_STATE_CONFLICT", ex.userMessage());
    }
}
