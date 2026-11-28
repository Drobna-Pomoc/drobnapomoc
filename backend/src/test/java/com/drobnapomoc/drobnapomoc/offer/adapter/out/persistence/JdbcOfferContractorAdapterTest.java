package com.drobnapomoc.drobnapomoc.offer.adapter.out.persistence;

import com.drobnapomoc.drobnapomoc.RepositoryTest;
import org.assertj.core.api.SoftAssertions;
import org.assertj.core.api.junit.jupiter.SoftAssertionsExtension;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.Import;

@RepositoryTest
@Import(JdbcOfferContractorAdapter.class)
@ExtendWith(SoftAssertionsExtension.class)
class JdbcOfferContractorAdapterTest {

    private static final long APPROVED_CONTRACTOR_ID = 3L;
    private static final long PENDING_CONTRACTOR_ID = 5L;
    private static final long ACCOUNT_WITHOUT_PROFILE_ID = 1L;

    @Autowired
    private JdbcOfferContractorAdapter adapter;

    @Test
    void testIsApproved_givenSeededProfiles_shouldReturnTrueOnlyForApproved(final SoftAssertions softly) {
        // when & then
        softly.assertThat(adapter.isApproved(APPROVED_CONTRACTOR_ID)).isTrue();
        softly.assertThat(adapter.isApproved(PENDING_CONTRACTOR_ID)).isFalse();
        softly.assertThat(adapter.isApproved(ACCOUNT_WITHOUT_PROFILE_ID)).isFalse();
    }
}
