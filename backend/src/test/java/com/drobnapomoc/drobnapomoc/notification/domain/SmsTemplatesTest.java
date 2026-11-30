package com.drobnapomoc.drobnapomoc.notification.domain;

import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class SmsTemplatesTest {

    private static final String LINK =
            SmsTemplates.link("http://localhost:5173/", "q3Zt0bH8xg4E1hY2m9vKpLwR5sNcJdTfUaQeXiOyB7k");
    private static final String GSM7_BASIC = "^[A-Za-z0-9 .,:;!?()/_\\-]+$";

    @Test
    void testLink_givenBaseUrlWithTrailingSlash_shouldBuildFrontendLinkPath() {
        // when & then
        assertThat(LINK).isEqualTo("http://localhost:5173/l/q3Zt0bH8xg4E1hY2m9vKpLwR5sNcJdTfUaQeXiOyB7k");
    }

    @Test
    void testVisitCode_givenPolishNameAndUtcTime_shouldUseWarsawTimeAndPlainLetters() {
        // when
        final var body = SmsTemplates.visitCode("Czesław", Instant.parse("2026-12-01T09:00:00Z"), "0427");

        // then
        assertThat(body).isEqualTo(
                "DrobnaPomoc: wykonawca Czeslaw przyjdzie 01.12 o 10:00. Kod wizyty: 0427. Sprawdz go przy drzwiach.");
    }

    @Test
    void testAllTemplates_givenLink_shouldFitOneGsm7SegmentWithPrefix() {
        // given
        final var bodies = List.of(
                SmsTemplates.tracking(LINK),
                SmsTemplates.offers(LINK),
                SmsTemplates.visitCode("Złotarączka", Instant.parse("2026-12-01T09:00:00Z"), "0427"),
                SmsTemplates.workConfirmation(LINK),
                SmsTemplates.qualityConfirmation(LINK),
                SmsTemplates.complaintReviewStarted(),
                SmsTemplates.complaintClosed(true),
                SmsTemplates.complaintClosed(false),
                SmsTemplates.caregiverConsent("Barbara Żółć", LINK)
        );

        // when & then
        assertThat(bodies).allSatisfy(body -> assertThat(body)
                .startsWith("DrobnaPomoc: ")
                .matches(GSM7_BASIC)
                .hasSizeLessThanOrEqualTo(160));
        assertThat(bodies.subList(0, 2)).allSatisfy(body -> assertThat(body).endsWith(LINK));
        assertThat(bodies.subList(3, 5)).allSatisfy(body -> assertThat(body).endsWith(LINK));
        assertThat(bodies.getLast()).endsWith(LINK).contains("Barbara Zolc");
    }
}
