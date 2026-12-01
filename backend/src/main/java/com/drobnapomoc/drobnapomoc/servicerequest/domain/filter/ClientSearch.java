package com.drobnapomoc.drobnapomoc.servicerequest.domain.filter;

import org.jspecify.annotations.Nullable;

import java.util.Objects;

public record ClientSearch(String text) {

    private static final int MIN_LENGTH = 2;
    private static final int NATIONAL_NUMBER_LENGTH = 9;
    private static final String COUNTRY_CODE = "48";

    public ClientSearch {
        Objects.requireNonNull(text, "Text cannot be null");
        text = text.trim();
        if (text.length() < MIN_LENGTH) {
            throw new IllegalArgumentException("client must have at least " + MIN_LENGTH + " characters");
        }
    }

    public static @Nullable ClientSearch of(final @Nullable String text) {
        return text == null ? null : new ClientSearch(text);
    }

    public String namePattern() {
        final var escaped = text.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_");
        return "%" + escaped + "%";
    }

    public @Nullable String phonePattern() {
        var digits = text.replaceAll("\\D", "");
        final var prefixed = text.startsWith("+" + COUNTRY_CODE) || digits.length() > NATIONAL_NUMBER_LENGTH;
        if (prefixed && digits.startsWith(COUNTRY_CODE)) {
            digits = digits.substring(COUNTRY_CODE.length());
        }
        return digits.isEmpty() ? null : "%" + digits + "%";
    }
}
