package com.drobnapomoc.drobnapomoc.assignment.adapter.out.visitcode;

import org.junit.jupiter.api.Test;

import java.util.stream.IntStream;

import static org.assertj.core.api.Assertions.assertThat;

class SecureRandomVisitCodeGeneratorTest {

    private final SecureRandomVisitCodeGenerator generator = new SecureRandomVisitCodeGenerator();

    @Test
    void testGenerate_givenManyCalls_shouldAlwaysReturnFourDigits() {
        // when
        final var codes = IntStream.range(0, 1000).mapToObj(i -> generator.generate()).toList();

        // then
        assertThat(codes).allMatch(code -> code.matches("^[0-9]{4}$"));
    }
}
