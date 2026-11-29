package com.drobnapomoc.drobnapomoc.shared.domain.pagination;

import org.assertj.core.api.SoftAssertions;
import org.assertj.core.api.junit.jupiter.SoftAssertionsExtension;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@ExtendWith(SoftAssertionsExtension.class)
class PageTest {

    @ParameterizedTest
    @CsvSource({"0, 0", "20, 1", "41, 3"})
    void testTotalPages_givenTotalElements_shouldRoundUpToFullPages(final long totalElements, final int expectedPages) {
        // given
        final var page = Page.of(List.of(), new PageRequest(0, PageRequest.DEFAULT_SIZE), totalElements);

        // when & then
        assertThat(page.totalPages()).isEqualTo(expectedPages);
    }

    @Test
    void testMap_givenPage_shouldMapItemsAndKeepMetadata(final SoftAssertions softly) {
        // given
        final var page = Page.of(List.of(1L, 2L), new PageRequest(3, 2), 8);

        // when
        final var mapped = page.map(id -> "#" + id);

        // then
        softly.assertThat(mapped.items()).containsExactly("#1", "#2");
        softly.assertThat(mapped.number()).isEqualTo(3);
        softly.assertThat(mapped.size()).isEqualTo(2);
        softly.assertThat(mapped.totalElements()).isEqualTo(8);
    }

    @Test
    void testOffset_givenPageAndSize_shouldSkipPreviousPages() {
        // when & then
        assertThat(new PageRequest(3, 20).offset()).isEqualTo(60);
    }

    @ParameterizedTest
    @CsvSource({"-1, 20", "0, 0", "0, 101"})
    void testPageRequest_givenPageOrSizeOutOfRange_shouldThrowIllegalArgumentException(final int page, final int size) {
        // when & then
        assertThatThrownBy(() -> new PageRequest(page, size)).isInstanceOf(IllegalArgumentException.class);
    }
}
