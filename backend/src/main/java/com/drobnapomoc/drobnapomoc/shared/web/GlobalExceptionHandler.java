package com.drobnapomoc.drobnapomoc.shared.web;

import com.drobnapomoc.drobnapomoc.api.model.ErrorResponseRest;
import com.drobnapomoc.drobnapomoc.api.model.FieldErrorRest;
import com.drobnapomoc.drobnapomoc.shared.domain.exception.AccessLinkExpiredException;
import com.drobnapomoc.drobnapomoc.shared.domain.exception.AccessLinkNotFoundException;
import com.drobnapomoc.drobnapomoc.shared.domain.exception.UnauthenticatedException;
import lombok.extern.slf4j.Slf4j;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.DisabledException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.web.csrf.CsrfException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.util.Objects;

@Slf4j
@Order()
@RestControllerAdvice
public class GlobalExceptionHandler extends BaseExceptionHandler {

    @ExceptionHandler(BadCredentialsException.class)
    public ResponseEntity<ErrorResponseRest> handleBadCredentials() {
        return errorResponse(HttpStatus.UNAUTHORIZED, "INVALID_CREDENTIALS", "Niepoprawny email lub hasło.");
    }

    @ExceptionHandler(DisabledException.class)
    public ResponseEntity<ErrorResponseRest> handleDisabled() {
        return errorResponse(HttpStatus.FORBIDDEN, "ACCOUNT_SUSPENDED", "Konto zostało zawieszone.");
    }

    @ExceptionHandler({AuthenticationException.class, UnauthenticatedException.class})
    public ResponseEntity<ErrorResponseRest> handleUnauthenticated() {
        return errorResponse(HttpStatus.UNAUTHORIZED, "UNAUTHENTICATED", "Wymagane zalogowanie.");
    }

    @ExceptionHandler(AccessLinkNotFoundException.class)
    public ResponseEntity<ErrorResponseRest> handleAccessLinkNotFound() {
        return errorResponse(HttpStatus.NOT_FOUND, "NOT_FOUND", "Nie znaleziono zasobu.");
    }

    @ExceptionHandler(AccessLinkExpiredException.class)
    public ResponseEntity<ErrorResponseRest> handleAccessLinkExpired() {
        return errorResponse(HttpStatus.GONE, "LINK_EXPIRED", "Link wygasł lub został już wykorzystany.");
    }

    @ExceptionHandler(CsrfException.class)
    public ResponseEntity<ErrorResponseRest> handleCsrf() {
        return errorResponse(HttpStatus.FORBIDDEN, "CSRF_INVALID", "Brakujący lub niepoprawny token CSRF.");
    }

    @ExceptionHandler(AccessDeniedException.class)
    public ResponseEntity<ErrorResponseRest> handleAccessDenied() {
        return errorResponse(HttpStatus.FORBIDDEN, "ACCESS_DENIED", "Brak uprawnień do tej operacji.");
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ErrorResponseRest> handleMethodArgumentNotValid(final MethodArgumentNotValidException ex) {
        final var fieldErrors = ex.getBindingResult().getFieldErrors().stream()
                .map(fieldError -> new FieldErrorRest(
                        fieldError.getField(),
                        Objects.requireNonNullElse(fieldError.getDefaultMessage(), "Niepoprawna wartość")
                ))
                .toList();

        return validationFailed(fieldErrors);
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<ErrorResponseRest> handleHttpMessageNotReadable() {
        return errorResponse(HttpStatus.BAD_REQUEST, "MALFORMED_REQUEST", "Treść żądania nie jest poprawnym JSON-em.");
    }

    /** The exception message is internal (often English, from domain invariants), so it goes to the log only. */
    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<ErrorResponseRest> handleIllegalArgument(final IllegalArgumentException ex) {
        log.warn("Rejected request with invalid argument: {}", ex.getMessage());
        return errorResponse(HttpStatus.BAD_REQUEST, "MALFORMED_REQUEST", "Niepoprawne parametry żądania.");
    }
}
