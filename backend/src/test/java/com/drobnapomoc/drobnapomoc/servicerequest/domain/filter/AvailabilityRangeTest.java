package com.drobnapomoc.drobnapomoc.servicerequest.domain.filter;

import org.assertj.core.api.SoftAssertions;
import org.assertj.core.api.junit.jupiter.SoftAssertionsExtension;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;

import java.time.Instant;
import java.time.LocalDate;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@ExtendWith(SoftAssertionsExtension.class)
class AvailabilityRangeTest {

    @Test
    void testStartsAt_givenDay_shouldReturnWarsawMidnight() {
        assertThat(new AvailabilityRange(LocalDate.parse("2026-12-01"), null).startsAt())
                .isEqualTo(Instant.parse("2026-11-30T23:00:00Z"));
    }

    @Test
    void testEndsBefore_givenDay_shouldReturnNextWarsawMidnight() {
        assertThat(new AvailabilityRange(null, LocalDate.parse("2026-12-01")).endsBefore())
                .isEqualTo(Instant.parse("2026-12-01T23:00:00Z"));
    }

    @Test
    void testAvailabilityRange_givenFromAfterTo_shouldThrow() {
        assertThatThrownBy(() -> new AvailabilityRange(LocalDate.parse("2026-12-02"), LocalDate.parse("2026-12-01")))
                .isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void testAny_givenNoBounds_shouldHaveNoInstants(final SoftAssertions softly) {
        // when
        final var range = AvailabilityRange.any();

        // then
        softly.assertThat(range.startsAt()).isNull();
        softly.assertThat(range.endsBefore()).isNull();
    }
}
