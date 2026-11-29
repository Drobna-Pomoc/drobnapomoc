package com.drobnapomoc.drobnapomoc.notification.domain;

import java.text.Normalizer;
import java.time.Instant;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;

/**
 * Texts of the SMS messages. Polish without diacritics, so that the GSM-7 alphabet keeps one segment at
 * 160 characters (Polish letters switch the message to UCS-2 and 70 characters per segment).
 */
public final class SmsTemplates {

    private static final String PREFIX = "DrobnaPomoc: ";
    private static final ZoneId WARSAW = ZoneId.of("Europe/Warsaw");
    private static final DateTimeFormatter DAY = DateTimeFormatter.ofPattern("dd.MM").withZone(WARSAW);
    private static final DateTimeFormatter TIME = DateTimeFormatter.ofPattern("HH:mm").withZone(WARSAW);

    private SmsTemplates() {
    }

    public static String link(final String baseUrl, final String token) {
        final var base = baseUrl.endsWith("/") ? baseUrl.substring(0, baseUrl.length() - 1) : baseUrl;
        return base + "/l/" + token;
    }

    public static String tracking(final String link) {
        return PREFIX + "przyjelismy zgloszenie. Status sprawdzisz tutaj: " + link;
    }

    public static String offers(final String link) {
        return PREFIX + "masz nowa oferte do zlecenia. Sprawdz i wybierz: " + link;
    }

    public static String visitCode(final String contractorFirstName, final Instant scheduledStart, final String code) {
        return PREFIX + "wykonawca " + plain(contractorFirstName) + " przyjdzie " + DAY.format(scheduledStart)
                + " o " + TIME.format(scheduledStart) + ". Kod wizyty: " + code + ". Sprawdz go przy drzwiach.";
    }

    public static String workConfirmation(final String link) {
        return PREFIX + "wykonawca zglosil koniec pracy. Potwierdz, czy zostala wykonana: " + link;
    }

    public static String qualityConfirmation(final String link) {
        return PREFIX + "dziekujemy. Ocen, czy praca zostala wykonana dobrze: " + link;
    }

    public static String complaintReviewStarted() {
        return PREFIX + "Twoja reklamacja jest rozpatrywana. Damy znac o decyzji.";
    }

    public static String complaintClosed(final boolean upheld) {
        return upheld
                ? PREFIX + "reklamacja zostala uznana. Skontaktujemy sie w sprawie dalszych krokow."
                : PREFIX + "reklamacja zostala odrzucona. W razie pytan zadzwon na infolinie.";
    }

    /** Drops Polish diacritics ({@code ł} has no decomposition, so it is replaced first). */
    private static String plain(final String text) {
        final var withoutL = text.replace('ł', 'l').replace('Ł', 'L');
        return Normalizer.normalize(withoutL, Normalizer.Form.NFD).replaceAll("\\p{M}", "");
    }
}
