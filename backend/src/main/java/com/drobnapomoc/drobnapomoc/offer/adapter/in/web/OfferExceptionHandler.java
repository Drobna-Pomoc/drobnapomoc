package com.drobnapomoc.drobnapomoc.offer.adapter.in.web;

import com.drobnapomoc.drobnapomoc.api.AdminOffersApiController;
import com.drobnapomoc.drobnapomoc.api.ContractorOffersApiController;
import com.drobnapomoc.drobnapomoc.api.OffersApiController;
import com.drobnapomoc.drobnapomoc.api.model.ErrorResponseRest;
import com.drobnapomoc.drobnapomoc.api.model.FieldErrorRest;
import com.drobnapomoc.drobnapomoc.offer.domain.exception.ActiveOfferAlreadyExistsException;
import com.drobnapomoc.drobnapomoc.offer.domain.exception.ContractorNotApprovedException;
import com.drobnapomoc.drobnapomoc.offer.domain.exception.OfferNotFoundException;
import com.drobnapomoc.drobnapomoc.offer.domain.exception.OfferNotSubmittedException;
import com.drobnapomoc.drobnapomoc.offer.domain.exception.OfferValidationException;
import com.drobnapomoc.drobnapomoc.offer.domain.exception.OwnServiceRequestOfferException;
import com.drobnapomoc.drobnapomoc.offer.domain.exception.ServiceRequestNotOpenException;
import com.drobnapomoc.drobnapomoc.shared.web.BaseModuleExceptionHandler;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

@RestControllerAdvice(assignableTypes = {
        ContractorOffersApiController.class,
        OffersApiController.class,
        AdminOffersApiController.class
})
public class OfferExceptionHandler extends BaseModuleExceptionHandler {

    @Override
    protected String notFoundMessage() {
        return "Nie znaleziono zasobu.";
    }

    @ExceptionHandler(OfferValidationException.class)
    public ResponseEntity<ErrorResponseRest> handleValidation(final OfferValidationException ex) {
        return validationFailed(ex.violations().stream()
                .map(violation -> new FieldErrorRest(violation.field(), violation.message()))
                .toList());
    }

    @ExceptionHandler(OfferNotFoundException.class)
    public ResponseEntity<ErrorResponseRest> handleNotFound() {
        return notFound();
    }

    @ExceptionHandler(ServiceRequestNotOpenException.class)
    public ResponseEntity<ErrorResponseRest> handleRequestNotOpen() {
        return errorResponse(HttpStatus.CONFLICT, "REQUEST_NOT_OPEN", "Zgłoszenie nie przyjmuje już nowych ofert.");
    }

    @ExceptionHandler(ActiveOfferAlreadyExistsException.class)
    public ResponseEntity<ErrorResponseRest> handleActiveOfferExists() {
        return errorResponse(
                HttpStatus.CONFLICT,
                "ACTIVE_OFFER_EXISTS",
                "Masz już aktywną ofertę dla tego zgłoszenia. Wycofaj ją, aby złożyć nową."
        );
    }

    @ExceptionHandler(OfferNotSubmittedException.class)
    public ResponseEntity<ErrorResponseRest> handleOfferNotSubmitted() {
        return errorResponse(
                HttpStatus.CONFLICT,
                "OFFER_NOT_SUBMITTED",
                "Operacja jest możliwa tylko dla oferty w statusie SUBMITTED."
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

    @ExceptionHandler(OwnServiceRequestOfferException.class)
    public ResponseEntity<ErrorResponseRest> handleOwnServiceRequest() {
        return errorResponse(
                HttpStatus.CONFLICT,
                "OWN_SERVICE_REQUEST",
                "Nie możesz złożyć oferty do własnego zgłoszenia."
        );
    }
}
