package com.drobnapomoc.drobnapomoc.shared.domain;

/**
 * Polish phone numbers, stored with the {@code +48} prefix.
 */
public final class PhoneNumber {

    private static final String POLAND_PREFIX = "+48";
    private static final int POLISH_LOCAL_DIGITS = 9;

    private PhoneNumber() {
    }

    /**
     * Adds the {@code +48} prefix to a number that passed the API pattern {@code ^(\+48)?[0-9]{9}$}.
     */
    public static String normalize(final String raw) {
        final var phone = raw.trim();
        return phone.startsWith(POLAND_PREFIX) ? phone : POLAND_PREFIX + phone;
    }

    /**
     * Normalizes a 9-digit Polish number by adding {@code +48}; leaves other formats trimmed as-is.
     */
    public static String normalizeIfPolish(final String raw) {
        final var phone = raw.trim();
        if (phone.length() == POLISH_LOCAL_DIGITS && phone.chars().allMatch(Character::isDigit)) {
            return POLAND_PREFIX + phone;
        }
        return phone;
    }
}
