package com.drobnapomoc.drobnapomoc.shared.web;

import com.drobnapomoc.drobnapomoc.shared.domain.pagination.Page;
import com.drobnapomoc.drobnapomoc.shared.domain.pagination.PageRequest;
import org.assertj.core.api.SoftAssertions;
import org.assertj.core.api.junit.jupiter.SoftAssertionsExtension;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

@ExtendWith(SoftAssertionsExtension.class)
class PaginationTest {

    @Test
    void testRequest_givenNoParameters_shouldUseFirstPageWithDefaultSize() {
        // when & then
        assertThat(Pagination.request(null, null)).isEqualTo(new PageRequest(0, PageRequest.DEFAULT_SIZE));
    }

    @Test
    void testRequest_givenParameters_shouldUseThem() {
        // when & then
        assertThat(Pagination.request(2, 5)).isEqualTo(new PageRequest(2, 5));
    }

    @Test
    void testPageInfo_givenPage_shouldExposeNumberSizeAndTotals(final SoftAssertions softly) {
        // when
        final var info = Pagination.pageInfo(Page.of(List.of(1L), new PageRequest(1, 10), 25));

        // then
        softly.assertThat(info.getNumber()).isEqualTo(1);
        softly.assertThat(info.getSize()).isEqualTo(10);
        softly.assertThat(info.getTotalElements()).isEqualTo(25);
        softly.assertThat(info.getTotalPages()).isEqualTo(3);
    }
}
