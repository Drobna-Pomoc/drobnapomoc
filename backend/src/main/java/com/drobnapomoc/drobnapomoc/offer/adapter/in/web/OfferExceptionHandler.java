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
        ContractorOffersApiController.class,
        OffersApiController.class,
        AdminOffersApiController.class
})
public class OfferExceptionHandler {

    private static final String NOT_FOUND_MESSAGE = "Nie znaleziono zasobu.";

    @ExceptionHandler(OfferValidationException.class)
    public ResponseEntity<ErrorResponseRest> handleValidation(final OfferValidationException ex) {
        final var error = new ErrorResponseRest("VALIDATION_FAILED", "Dane nie przeszły walidacji.");
        error.setErrors(ex.violations().stream()
                .map(violation -> new FieldErrorRest(violation.field(), violation.message()))
                .toList());
        return ResponseEntity.status(HttpStatus.UNPROCESSABLE_CONTENT).body(error);
    }

    @ExceptionHandler({
            OfferNotFoundException.class,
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
                HttpStatus.CONFLICT,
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

    private static ResponseEntity<ErrorResponseRest> errorResponse(
            final HttpStatus status,
            final String code,
            final String message
    ) {
        return ResponseEntity.status(status).body(new ErrorResponseRest(code, message));
    }
}
