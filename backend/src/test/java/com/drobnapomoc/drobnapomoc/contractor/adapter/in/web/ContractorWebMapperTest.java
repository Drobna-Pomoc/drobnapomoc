package com.drobnapomoc.drobnapomoc.contractor.adapter.in.web;

import com.drobnapomoc.drobnapomoc.api.model.ContractorApplicationInputRest;
import com.drobnapomoc.drobnapomoc.api.model.ContractorVerificationStatusRest;
import com.drobnapomoc.drobnapomoc.api.model.UpdateContractorProfileInputRest;
import com.drobnapomoc.drobnapomoc.contractor.domain.AdminContractorProfile;
import com.drobnapomoc.drobnapomoc.contractor.domain.ContractorAccount;
import com.drobnapomoc.drobnapomoc.contractor.domain.ContractorProfile;
import com.drobnapomoc.drobnapomoc.contractor.domain.ContractorVerificationStatus;
import org.assertj.core.api.SoftAssertions;
import org.assertj.core.api.junit.jupiter.SoftAssertionsExtension;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;
import org.mapstruct.factory.Mappers;

import java.time.Instant;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Objects;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;

@ExtendWith(SoftAssertionsExtension.class)
class ContractorWebMapperTest {

    private static final Instant SUBMITTED_AT = Instant.parse("2026-11-28T10:00:00Z");
    private static final Instant VERIFIED_AT = Instant.parse("2026-11-28T12:00:00Z");

    private final ContractorWebMapper mapper = Mappers.getMapper(ContractorWebMapper.class);

    @Test
    void testToCommand_givenApplicationInput_shouldMapFields(final SoftAssertions softly) {
        // given
        final var rest = new ContractorApplicationInputRest()
                .bio("Hydraulik")
                .applicationNote("Uprawnienia");

        // when
        final var command = mapper.toCommand(rest);

        // then
        softly.assertThat(command.bio()).isEqualTo("Hydraulik");
        softly.assertThat(command.applicationNote()).isEqualTo("Uprawnienia");
    }

    @Test
    void testToCommand_givenUpdateProfileInput_shouldMapFields(final SoftAssertions softly) {
        // given
        final var rest = new UpdateContractorProfileInputRest(Set.of(1L, 2L), Set.of(3L))
                .bio("Opis");

        // when
        final var command = mapper.toCommand(rest);

        // then
        softly.assertThat(command.bio()).isEqualTo("Opis");
        softly.assertThat(command.categoryIds()).containsExactlyInAnyOrder(1L, 2L);
        softly.assertThat(command.districtIds()).containsExactly(3L);
    }

    @Test
    void testToRest_givenContractorProfile_shouldMapAllFields(final SoftAssertions softly) {
        // given
        final var profile = new ContractorProfile(
                42L,
                ContractorVerificationStatus.APPROVED,
                "Bio",
                "Note",
                null,
                6L,
                VERIFIED_AT,
                SUBMITTED_AT,
                Set.of(1L, 2L),
                Set.of(1L)
        );

        // when
        final var rest = mapper.toRest(profile);

        // then
        softly.assertThat(rest.getAccountId()).isEqualTo(42L);
        softly.assertThat(rest.getVerificationStatus()).isEqualTo(ContractorVerificationStatusRest.APPROVED);
        softly.assertThat(rest.getBio()).isEqualTo("Bio");
        softly.assertThat(rest.getApplicationNote()).isEqualTo("Note");
        softly.assertThat(rest.getRejectionReason()).isNull();
        softly.assertThat(rest.getCategoryIds()).containsExactlyInAnyOrder(1L, 2L);
        softly.assertThat(rest.getDistrictIds()).containsExactly(1L);
        softly.assertThat(rest.getSubmittedAt()).isEqualTo(OffsetDateTime.ofInstant(SUBMITTED_AT, ZoneOffset.UTC));
        softly.assertThat(rest.getVerifiedAt()).isEqualTo(OffsetDateTime.ofInstant(VERIFIED_AT, ZoneOffset.UTC));
    }

    @Test
    void testToAdminListRest_givenAdminProfile_shouldMapAccountAndProfileFields(final SoftAssertions softly) {
        // given
        final var adminProfile = new AdminContractorProfile(
                new ContractorAccount(42L, "czeslaw@example.com", "Czesław", "Fachowiec", "+48600000003"),
                new ContractorProfile(
                        42L,
                        ContractorVerificationStatus.REJECTED,
                        "Bio",
                        "Note",
                        "Brak doświadczenia",
                        6L,
                        VERIFIED_AT,
                        SUBMITTED_AT,
                        Set.of(),
                        Set.of()
                )
        );

        // when
        final var list = mapper.toAdminListRest(List.of(adminProfile));

        // then
        assertThat(list).singleElement().satisfies(rest -> {
            softly.assertThat(rest.getAccount().getId()).isEqualTo(42L);
            softly.assertThat(rest.getAccount().getEmail()).isEqualTo("czeslaw@example.com");
            softly.assertThat(rest.getAccount().getFirstName()).isEqualTo("Czesław");
            softly.assertThat(rest.getAccount().getLastName()).isEqualTo("Fachowiec");
            softly.assertThat(rest.getAccount().getPhone()).isEqualTo("+48600000003");
            softly.assertThat(rest.getVerificationStatus()).isEqualTo(ContractorVerificationStatusRest.REJECTED);
            softly.assertThat(rest.getRejectionReason()).isEqualTo("Brak doświadczenia");
            softly.assertThat(rest.getVerifiedBy()).isEqualTo(6L);
            softly.assertThat(rest.getCategoryIds()).isEmpty();
            softly.assertThat(rest.getDistrictIds()).isEmpty();
        });
    }

    @ParameterizedTest
    @EnumSource(ContractorVerificationStatusRest.class)
    void testToDomainAndToRest_givenStatus_shouldRoundTrip(final ContractorVerificationStatusRest status) {
        final var domain = Objects.requireNonNull(mapper.toDomain(status));
        assertThat(mapper.toRest(domain)).isEqualTo(status);
    }

    @Test
    void testToDomain_givenNullStatus_shouldReturnNull() {
        assertThat(mapper.toDomain(null)).isNull();
    }
}
