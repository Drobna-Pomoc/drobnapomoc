package com.drobnapomoc.drobnapomoc.servicerequest.adapter.in.web;

import com.drobnapomoc.drobnapomoc.api.AdminServiceRequestsApiController;
import com.drobnapomoc.drobnapomoc.api.ContractorServiceRequestsApiController;
import com.drobnapomoc.drobnapomoc.api.ServiceRequestsApiController;
import com.drobnapomoc.drobnapomoc.api.model.ErrorResponseRest;
import com.drobnapomoc.drobnapomoc.api.model.FieldErrorRest;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.exception.ContractorNotApprovedException;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.exception.ServiceRequestNotCancellableException;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.exception.ServiceRequestNotFoundException;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.exception.ServiceRequestValidationException;
import com.drobnapomoc.drobnapomoc.shared.web.BaseModuleExceptionHandler;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

@RestControllerAdvice(assignableTypes = {
        ServiceRequestsApiController.class,
        ContractorServiceRequestsApiController.class,
        AdminServiceRequestsApiController.class
})
public class ServiceRequestExceptionHandler extends BaseModuleExceptionHandler {

    @Override
    protected String notFoundMessage() {
        return "Nie znaleziono zgłoszenia.";
    }

    @ExceptionHandler(ServiceRequestValidationException.class)
    public ResponseEntity<ErrorResponseRest> handleValidation(final ServiceRequestValidationException ex) {
        return validationFailed(ex.violations().stream()
                .map(violation -> new FieldErrorRest(violation.field(), violation.message()))
                .toList());
    }

    @ExceptionHandler(ServiceRequestNotFoundException.class)
    public ResponseEntity<ErrorResponseRest> handleNotFound() {
        return notFound();
    }

    @ExceptionHandler(ServiceRequestNotCancellableException.class)
    public ResponseEntity<ErrorResponseRest> handleNotCancellable() {
        return errorResponse(
                HttpStatus.CONFLICT,
                "SERVICE_REQUEST_NOT_CANCELLABLE",
                "Można anulować tylko otwarte zgłoszenie."
        );
    }

    @ExceptionHandler(ContractorNotApprovedException.class)
    public ResponseEntity<ErrorResponseRest> handleContractorNotApproved() {
        return errorResponse(
                HttpStatus.FORBIDDEN,
                "CONTRACTOR_NOT_APPROVED",
                "Konto wykonawcy nie zostało jeszcze zatwierdzone."
        );
    }
}
