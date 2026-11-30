package com.drobnapomoc.drobnapomoc.contractor.adapter.out.persistence;

import com.drobnapomoc.drobnapomoc.RepositoryTest;
import com.drobnapomoc.drobnapomoc.contractor.domain.AdminContractorProfile;
import com.drobnapomoc.drobnapomoc.contractor.domain.ContractorApplication;
import com.drobnapomoc.drobnapomoc.contractor.domain.ContractorVerificationStatus;
import com.drobnapomoc.drobnapomoc.contractor.domain.exception.ContractorApplicationAlreadyExistsException;
import com.drobnapomoc.drobnapomoc.shared.domain.pagination.PageRequest;
import org.assertj.core.api.SoftAssertions;
import org.assertj.core.api.junit.jupiter.SoftAssertionsExtension;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.Import;

import java.time.Instant;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@RepositoryTest
@Import({
        JdbcContractorProfileRepository.class,
        ContractorProfileRowMapper.class,
        AdminContractorProfileRowMapper.class,
        ContractorSelectionRowMapper.class
})
@ExtendWith(SoftAssertionsExtension.class)
class JdbcContractorProfileRepositoryTest {

    private static final PageRequest FIRST_PAGE = new PageRequest(0, PageRequest.DEFAULT_SIZE);
    private static final long ACCOUNT_WITHOUT_PROFILE_ID = 1L;
    private static final long APPROVED_CONTRACTOR_ID = 3L;
    private static final long SECOND_APPROVED_ID = 4L;
    private static final long PENDING_CONTRACTOR_ID = 5L;
    private static final long CONSULTANT_ID = 6L;
    private static final long REJECTED_CONTRACTOR_ID = 7L;
    private static final long SUSPENDED_CONTRACTOR_ID = 8L;
    private static final Instant NOW = Instant.parse("2026-11-28T15:00:00Z");

    @Autowired
    private JdbcContractorProfileRepository repository;

    @Test
    void testIsApproved_givenSeededProfiles_shouldReturnTrueOnlyForApproved(final SoftAssertions softly) {
        // when & then
        softly.assertThat(repository.isApproved(APPROVED_CONTRACTOR_ID)).isTrue();
        softly.assertThat(repository.isApproved(PENDING_CONTRACTOR_ID)).isFalse();
        softly.assertThat(repository.isApproved(SUSPENDED_CONTRACTOR_ID)).isFalse();
        softly.assertThat(repository.isApproved(ACCOUNT_WITHOUT_PROFILE_ID)).isFalse();
    }

    @Test
    void testFindByAccountId_givenSeededApprovedProfile_shouldMapFieldsCategoriesAndDistricts(final SoftAssertions softly) {
        // when
        final var loaded = repository.findByAccountId(APPROVED_CONTRACTOR_ID);

        // then
        assertThat(loaded).hasValueSatisfying(profile -> {
            softly.assertThat(profile.accountId()).isEqualTo(APPROVED_CONTRACTOR_ID);
            softly.assertThat(profile.verificationStatus()).isEqualTo(ContractorVerificationStatus.APPROVED);
            softly.assertThat(profile.bio()).isEqualTo("Hydraulik i elektryk");
            softly.assertThat(profile.applicationNote()).isEqualTo("Uprawnienia SEP");
            softly.assertThat(profile.categoryIds()).containsExactly(1L, 2L);
            softly.assertThat(profile.districtIds()).containsExactly(1L, 2L);
        });
    }

    @Test
    void testFindAllAdmin_givenOptionalStatusFilter_shouldOrderOldestFirstAndFilter(final SoftAssertions softly) {
        // when
        final var all = repository.findAllAdmin(null, FIRST_PAGE).items();
        final var pendingOnly = repository.findAllAdmin(ContractorVerificationStatus.PENDING, FIRST_PAGE).items();

        // then
        softly.assertThat(all)
                .extracting(item -> item.account().id())
                .containsExactly(
                        APPROVED_CONTRACTOR_ID,
                        SECOND_APPROVED_ID,
                        PENDING_CONTRACTOR_ID,
                        REJECTED_CONTRACTOR_ID,
                        SUSPENDED_CONTRACTOR_ID
                );
        softly.assertThat(pendingOnly)
                .extracting(AdminContractorProfile::account)
                .singleElement()
                .satisfies(account -> {
                    softly.assertThat(account.id()).isEqualTo(PENDING_CONTRACTOR_ID);
                    softly.assertThat(account.email()).isEqualTo("seed.pending@example.com");
                    softly.assertThat(account.firstName()).isEqualTo("Piotr");
                });
    }

    @Test
    void testCreateApplication_givenNewAndDuplicateAccount_shouldPersistThenThrowAlreadyExists(final SoftAssertions softly) {
        // given
        final var application = new ContractorApplication(ACCOUNT_WITHOUT_PROFILE_ID, "Złota rączka", "Notatka", NOW);

        // when
        final var created = repository.createApplication(application);

        // then
        softly.assertThat(created.accountId()).isEqualTo(ACCOUNT_WITHOUT_PROFILE_ID);
        softly.assertThat(created.verificationStatus()).isEqualTo(ContractorVerificationStatus.PENDING);
        softly.assertThat(created.bio()).isEqualTo("Złota rączka");
        softly.assertThat(created.applicationNote()).isEqualTo("Notatka");
        softly.assertThat(created.submittedAt()).isEqualTo(NOW);
        softly.assertThat(created.categoryIds()).isEmpty();
        softly.assertThat(created.districtIds()).isEmpty();
        assertThatThrownBy(() -> repository.createApplication(application))
                .isInstanceOf(ContractorApplicationAlreadyExistsException.class);
    }

    @Test
    void testResubmitApplication_givenRejectedProfile_shouldResetVerificationFieldsToPending(final SoftAssertions softly) {
        // when
        final var resubmitted = repository.resubmitApplication(
                new ContractorApplication(REJECTED_CONTRACTOR_ID, "Poprawione bio", "Nowa notatka", NOW)
        );

        // then
        softly.assertThat(resubmitted).isTrue();
        softly.assertThat(repository.findByAccountId(REJECTED_CONTRACTOR_ID)).hasValueSatisfying(profile -> {
            softly.assertThat(profile.verificationStatus()).isEqualTo(ContractorVerificationStatus.PENDING);
            softly.assertThat(profile.bio()).isEqualTo("Poprawione bio");
            softly.assertThat(profile.applicationNote()).isEqualTo("Nowa notatka");
            softly.assertThat(profile.rejectionReason()).isNull();
            softly.assertThat(profile.verifiedBy()).isNull();
            softly.assertThat(profile.verifiedAt()).isNull();
            softly.assertThat(profile.submittedAt()).isEqualTo(NOW);
        });
    }

    @Test
    void testUpdateProfile_givenCategoriesDistrictsAndClearingThem_shouldReplaceSelections(final SoftAssertions softly) {
        // when
        final var updated = repository.updateProfile(SECOND_APPROVED_ID, "Zaktualizowany opis", Set.of(2L, 1L), Set.of(3L));
        final var cleared = repository.updateProfile(SECOND_APPROVED_ID, null, Set.of(), Set.of());

        // then
        softly.assertThat(updated.bio()).isEqualTo("Zaktualizowany opis");
        softly.assertThat(updated.categoryIds()).containsExactly(1L, 2L);
        softly.assertThat(updated.districtIds()).containsExactly(3L);
        softly.assertThat(cleared.bio()).isNull();
        softly.assertThat(cleared.categoryIds()).isEmpty();
        softly.assertThat(cleared.districtIds()).isEmpty();
    }

    @Test
    void testApproveRejectAndSuspend_givenSeededProfiles_shouldEnforceAllowedStateTransitions(final SoftAssertions softly) {
        // when & then
        softly.assertThat(repository.approve(PENDING_CONTRACTOR_ID, CONSULTANT_ID, NOW)).isTrue();
        softly.assertThat(repository.approve(PENDING_CONTRACTOR_ID, CONSULTANT_ID, NOW)).isFalse();
        softly.assertThat(repository.findAdminByAccountId(PENDING_CONTRACTOR_ID)).hasValueSatisfying(admin -> {
            softly.assertThat(admin.profile().verificationStatus()).isEqualTo(ContractorVerificationStatus.APPROVED);
            softly.assertThat(admin.profile().verifiedBy()).isEqualTo(CONSULTANT_ID);
            softly.assertThat(admin.profile().verifiedAt()).isEqualTo(NOW);
        });

        softly.assertThat(repository.suspend(APPROVED_CONTRACTOR_ID, CONSULTANT_ID, NOW)).isTrue();
        softly.assertThat(repository.suspend(APPROVED_CONTRACTOR_ID, CONSULTANT_ID, NOW)).isFalse();
        softly.assertThat(repository.approve(SUSPENDED_CONTRACTOR_ID, CONSULTANT_ID, NOW)).isTrue();

        final var freshApplication = repository.createApplication(
                new ContractorApplication(ACCOUNT_WITHOUT_PROFILE_ID, "Opis", null, NOW)
        );
        softly.assertThat(repository.reject(freshApplication.accountId(), "Niekompletne dane", CONSULTANT_ID, NOW)).isTrue();
        softly.assertThat(repository.findByAccountId(freshApplication.accountId())).hasValueSatisfying(rejected -> {
            softly.assertThat(rejected.verificationStatus()).isEqualTo(ContractorVerificationStatus.REJECTED);
            softly.assertThat(rejected.rejectionReason()).isEqualTo("Niekompletne dane");
        });
    }
    @Test
    void testFindAllAdmin_givenPage_shouldAttachSelectionsOfEachContractorOnIt(final SoftAssertions softly) {
        // when
        final var page = repository.findAllAdmin(null, new PageRequest(0, 2));

        // then
        softly.assertThat(page.items()).allSatisfy(item -> {
            final var single = repository.findAdminByAccountId(item.account().id()).orElseThrow();
            softly.assertThat(item.profile().categoryIds()).isEqualTo(single.profile().categoryIds());
            softly.assertThat(item.profile().districtIds()).isEqualTo(single.profile().districtIds());
        });
        softly.assertThat(page.items().getFirst().profile().categoryIds()).containsExactly(1L, 2L);
    }

    @Test
    void testFindAllAdmin_givenPageSizeTwo_shouldReturnPagesOldestFirst(final SoftAssertions softly) {
        // when
        final var first = repository.findAllAdmin(null, new PageRequest(0, 2));
        final var second = repository.findAllAdmin(null, new PageRequest(1, 2));
        final var third = repository.findAllAdmin(null, new PageRequest(2, 2));

        // then
        softly.assertThat(first.items()).extracting(item -> item.account().id())
                .containsExactly(APPROVED_CONTRACTOR_ID, SECOND_APPROVED_ID);
        softly.assertThat(second.items()).extracting(item -> item.account().id())
                .containsExactly(PENDING_CONTRACTOR_ID, REJECTED_CONTRACTOR_ID);
        softly.assertThat(third.items()).extracting(item -> item.account().id())
                .containsExactly(SUSPENDED_CONTRACTOR_ID);
        softly.assertThat(first.totalElements()).isEqualTo(5);
        softly.assertThat(first.totalPages()).isEqualTo(3);
    }
}
