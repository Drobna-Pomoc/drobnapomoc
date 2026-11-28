package com.drobnapomoc.drobnapomoc.complaint.domain.exception;

import java.util.Objects;

public final class ComplaintStateConflictException extends RuntimeException {

    public static final String START_REVIEW_NOT_ALLOWED =
            "Rozpatrywanie można rozpocząć tylko dla reklamacji w statusie OPEN.";
    public static final String ALREADY_CLOSED =
            "Reklamacja została już zamknięta.";

    private final String userMessage;

    public ComplaintStateConflictException(final String userMessage) {
        super(Objects.requireNonNull(userMessage, "UserMessage cannot be null"));
        this.userMessage = userMessage;
    }

    public String userMessage() {
        return userMessage;
    }
}
