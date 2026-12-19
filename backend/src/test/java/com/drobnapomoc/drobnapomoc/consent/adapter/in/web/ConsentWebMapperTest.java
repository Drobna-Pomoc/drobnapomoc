package com.drobnapomoc.drobnapomoc.consent.adapter.in.web;

import com.drobnapomoc.drobnapomoc.api.model.ConsentPolicyRest;
import com.drobnapomoc.drobnapomoc.api.model.ConsentRest;
import com.drobnapomoc.drobnapomoc.api.model.ConsentSourceRest;
import com.drobnapomoc.drobnapomoc.api.model.ConsentTypeRest;
import com.drobnapomoc.drobnapomoc.consent.domain.ConsentSource;
import com.drobnapomoc.drobnapomoc.consent.domain.ConsentType;
import org.assertj.core.api.SoftAssertions;
import org.assertj.core.api.junit.jupiter.SoftAssertionsExtension;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;

import java.time.ZoneOffset;
import java.util.Arrays;
import java.util.List;

import static com.drobnapomoc.drobnapomoc.consent.ConsentTestData.ACCOUNT_ID;
import static com.drobnapomoc.drobnapomoc.consent.ConsentTestData.CAREGIVER_CLAUSE;
import static com.drobnapomoc.drobnapomoc.consent.ConsentTestData.CLIENT_ID;
import static com.drobnapomoc.drobnapomoc.consent.ConsentTestData.CONSENT_ID;
import static com.drobnapomoc.drobnapomoc.consent.ConsentTestData.CONSULTANT_ID;
import static com.drobnapomoc.drobnapomoc.consent.ConsentTestData.DATA_PROCESSING_CLAUSE;
import static com.drobnapomoc.drobnapomoc.consent.ConsentTestData.EFFECTIVE_FROM;
import static com.drobnapomoc.drobnapomoc.consent.ConsentTestData.GIVEN_AT;
import static com.drobnapomoc.drobnapomoc.consent.ConsentTestData.POLICY_VERSION;
import static com.drobnapomoc.drobnapomoc.consent.ConsentTestData.WITHDRAWN_AT;
import static com.drobnapomoc.drobnapomoc.consent.ConsentTestData.activeDataProcessingConsent;
import static com.drobnapomoc.drobnapomoc.consent.ConsentTestData.caregiverConsent;
import static com.drobnapomoc.drobnapomoc.consent.ConsentTestData.samplePolicy;
import static org.assertj.core.api.Assertions.assertThat;

@ExtendWith(SoftAssertionsExtension.class)
class ConsentWebMapperTest {

    private final ConsentWebMapper mapper = new ConsentWebMapperImpl();

    @Test
    void testToRest_givenConsentPolicy_shouldMapAllFields() {
        // when
        final var rest = mapper.toRest(samplePolicy());

        // then
        assertThat(rest).isEqualTo(new ConsentPolicyRest(
                POLICY_VERSION, EFFECTIVE_FROM, DATA_PROCESSING_CLAUSE, CAREGIVER_CLAUSE));
    }

    @Test
    void testToRest_givenConsentWithAndWithoutOptionalFields_shouldMapCorrectly(final SoftAssertions softly) {
        // when
        final var minimal = mapper.toRest(activeDataProcessingConsent());
        final var full = mapper.toRest(caregiverConsent(WITHDRAWN_AT));

        // then
        softly.assertThat(minimal).isEqualTo(new ConsentRest(
                CONSENT_ID, ConsentTypeRest.DATA_PROCESSING, ConsentSourceRest.ACCOUNT_REGISTRATION,
                POLICY_VERSION, GIVEN_AT.atOffset(ZoneOffset.UTC)).accountId(ACCOUNT_ID));
        softly.assertThat(full).isEqualTo(new ConsentRest(
                CONSENT_ID + 1, ConsentTypeRest.CAREGIVER_REPRESENTATION, ConsentSourceRest.PHONE,
                POLICY_VERSION, GIVEN_AT.atOffset(ZoneOffset.UTC))
                .accountId(ACCOUNT_ID)
                .clientId(CLIENT_ID)
                .recordedBy(CONSULTANT_ID)
                .withdrawnAt(WITHDRAWN_AT.atOffset(ZoneOffset.UTC)));
    }

    @Test
    void testToDomain_givenNullAndNonNullEnums_shouldMapCorrectly(final SoftAssertions softly) {
        softly.assertThat(mapper.toDomain((ConsentTypeRest) null)).isNull();
        softly.assertThat(mapper.toDomain((ConsentSourceRest) null)).isNull();
        softly.assertThat(mapper.toDomain(ConsentTypeRest.DATA_PROCESSING)).isEqualTo(ConsentType.DATA_PROCESSING);
        softly.assertThat(mapper.toDomain(ConsentSourceRest.PHONE)).isEqualTo(ConsentSource.PHONE);
        softly.assertThat(mapper.toRestConsents(List.of())).isEmpty();
    }

    @Test
    void testEnums_givenGeneratedRestEnums_shouldHaveMatchingConstants(final SoftAssertions softly) {
        softly.assertThat(names(ConsentType.values())).isEqualTo(names(ConsentTypeRest.values()));
        softly.assertThat(names(ConsentSource.values())).isEqualTo(names(ConsentSourceRest.values()));
    }

    private static List<String> names(final Enum<?>[] values) {
        return Arrays.stream(values).map(Enum::name).toList();
    }
}
