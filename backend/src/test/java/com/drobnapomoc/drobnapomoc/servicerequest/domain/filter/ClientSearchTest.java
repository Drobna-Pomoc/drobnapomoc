package com.drobnapomoc.drobnapomoc.servicerequest.domain.filter;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class ClientSearchTest {

    @Test
    void testClientSearch_givenOneCharacterAfterTrim_shouldThrow() {
        assertThatThrownBy(() -> new ClientSearch(" a ")).isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void testNamePattern_givenWildcards_shouldEscapeThem() {
        assertThat(new ClientSearch("50%_x").namePattern()).isEqualTo("%50\\%\\_x%");
    }

    @Test
    void testPhonePattern_givenSpacedNumberWithPrefix_shouldKeepNationalDigits() {
        assertThat(new ClientSearch("+48 600-123").phonePattern()).isEqualTo("%600123%");
    }

    @Test
    void testPhonePattern_givenNineDigitsStartingWith48_shouldKeepThem() {
        assertThat(new ClientSearch("481234567").phonePattern()).isEqualTo("%481234567%");
    }

    @Test
    void testPhonePattern_givenNoDigits_shouldBeNull() {
        assertThat(new ClientSearch("Nowak").phonePattern()).isNull();
    }

    @Test
    void testOf_givenNull_shouldReturnNull() {
        assertThat(ClientSearch.of(null)).isNull();
    }
}
