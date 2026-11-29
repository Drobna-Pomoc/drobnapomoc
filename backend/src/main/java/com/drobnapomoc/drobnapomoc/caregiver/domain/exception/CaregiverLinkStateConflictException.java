package com.drobnapomoc.drobnapomoc.caregiver.domain.exception;

import java.util.Objects;

public final class CaregiverLinkStateConflictException extends RuntimeException {

    public static final String UPDATE_REQUIRES_ACTIVE =
            "Dane podopiecznego można edytować tylko dla aktywnego powiązania.";
    public static final String REVOKE_NOT_ALLOWED =
            "Nie można odwołać powiązania w bieżącym statusie.";
    public static final String DECISION_REQUIRES_PENDING =
            "Decyzję można podjąć tylko dla oczekującego zaproszenia.";
    public static final String CLIENT_REVOKE_REQUIRES_ACTIVE =
            "Można odwołać tylko aktywnego opiekuna.";

    private final String userMessage;

    public CaregiverLinkStateConflictException(final String userMessage) {
        super(Objects.requireNonNull(userMessage, "UserMessage cannot be null"));
        this.userMessage = userMessage;
    }

    public String userMessage() {
        return userMessage;
    }
}
