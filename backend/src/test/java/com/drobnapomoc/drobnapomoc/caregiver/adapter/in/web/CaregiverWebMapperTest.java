package com.drobnapomoc.drobnapomoc.caregiver.adapter.in.web;

import com.drobnapomoc.drobnapomoc.api.model.CaregiverClientInputRest;
import com.drobnapomoc.drobnapomoc.api.model.CaregiverLinkStatusRest;
import com.drobnapomoc.drobnapomoc.api.model.UpdateCaregiverClientInputRest;
import com.drobnapomoc.drobnapomoc.caregiver.application.command.RequestCaregiverLinkCommand;
import com.drobnapomoc.drobnapomoc.caregiver.application.command.UpdateCaregiverClientCommand;
import com.drobnapomoc.drobnapomoc.caregiver.domain.CaregiverLinkStatus;
import org.assertj.core.api.SoftAssertions;
import org.assertj.core.api.junit.jupiter.SoftAssertionsExtension;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;

import java.time.ZoneOffset;
import java.util.List;

import static com.drobnapomoc.drobnapomoc.caregiver.CaregiverTestData.APARTMENT_NUMBER;
import static com.drobnapomoc.drobnapomoc.caregiver.CaregiverTestData.CAREGIVER_ACCOUNT_ID;
import static com.drobnapomoc.drobnapomoc.caregiver.CaregiverTestData.CAREGIVER_FIRST_NAME;
import static com.drobnapomoc.drobnapomoc.caregiver.CaregiverTestData.CAREGIVER_LAST_NAME;
import static com.drobnapomoc.drobnapomoc.caregiver.CaregiverTestData.CAREGIVER_PHONE;
import static com.drobnapomoc.drobnapomoc.caregiver.CaregiverTestData.CLIENT_ID;
import static com.drobnapomoc.drobnapomoc.caregiver.CaregiverTestData.CREATED_AT;
import static com.drobnapomoc.drobnapomoc.caregiver.CaregiverTestData.DECIDED_AT;
import static com.drobnapomoc.drobnapomoc.caregiver.CaregiverTestData.DISTRICT_ID;
import static com.drobnapomoc.drobnapomoc.caregiver.CaregiverTestData.HOUSE_NUMBER;
import static com.drobnapomoc.drobnapomoc.caregiver.CaregiverTestData.LINK_ID;
import static com.drobnapomoc.drobnapomoc.caregiver.CaregiverTestData.POSTAL_CODE;
import static com.drobnapomoc.drobnapomoc.caregiver.CaregiverTestData.REVOKED_AT;
import static com.drobnapomoc.drobnapomoc.caregiver.CaregiverTestData.SENIOR_FIRST_NAME;
import static com.drobnapomoc.drobnapomoc.caregiver.CaregiverTestData.SENIOR_LAST_NAME;
import static com.drobnapomoc.drobnapomoc.caregiver.CaregiverTestData.SENIOR_PHONE;
import static com.drobnapomoc.drobnapomoc.caregiver.CaregiverTestData.STREET;
import static com.drobnapomoc.drobnapomoc.caregiver.CaregiverTestData.caregiverLink;
import static com.drobnapomoc.drobnapomoc.caregiver.CaregiverTestData.clientLink;

@ExtendWith(SoftAssertionsExtension.class)
class CaregiverWebMapperTest {

    private final CaregiverWebMapper mapper = new CaregiverWebMapperImpl();

    @Test
    void testToCommand_givenCaregiverClientInputRest_shouldMapAllFields() {
        // given
        final var input = new CaregiverClientInputRest(
                SENIOR_FIRST_NAME, SENIOR_LAST_NAME, SENIOR_PHONE, STREET, HOUSE_NUMBER, POSTAL_CODE, DISTRICT_ID
        ).apartmentNumber(APARTMENT_NUMBER);

        // when
        final var command = mapper.toCommand(input);

        // then
        org.assertj.core.api.Assertions.assertThat(command).isEqualTo(new RequestCaregiverLinkCommand(
                SENIOR_FIRST_NAME, SENIOR_LAST_NAME, SENIOR_PHONE, STREET, HOUSE_NUMBER, APARTMENT_NUMBER, POSTAL_CODE, DISTRICT_ID
        ));
    }

    @Test
    void testToUpdateCommand_givenLinkIdAndRestInput_shouldMapAllFields() {
        // given
        final var input = new UpdateCaregiverClientInputRest(
                SENIOR_FIRST_NAME, SENIOR_LAST_NAME, STREET, HOUSE_NUMBER, POSTAL_CODE, DISTRICT_ID
        ).apartmentNumber(APARTMENT_NUMBER);

        // when
        final var command = mapper.toUpdateCommand(LINK_ID, input);

        // then
        org.assertj.core.api.Assertions.assertThat(command).isEqualTo(new UpdateCaregiverClientCommand(
                LINK_ID, SENIOR_FIRST_NAME, SENIOR_LAST_NAME, STREET, HOUSE_NUMBER, APARTMENT_NUMBER, POSTAL_CODE, DISTRICT_ID
        ));
    }

    @Test
    void testToRest_givenPendingAndRevokedCaregiverLinks_shouldMapHasAccountAndTimestamps(final SoftAssertions softly) {
        // when
        final var pendingRest = mapper.toRest(caregiverLink(CaregiverLinkStatus.PENDING));
        final var revokedRest = mapper.toRest(caregiverLink(CaregiverLinkStatus.REVOKED));

        // then
        softly.assertThat(pendingRest.getId()).isEqualTo(LINK_ID);
        softly.assertThat(pendingRest.getClientId()).isEqualTo(CLIENT_ID);
        softly.assertThat(pendingRest.getStatus()).isEqualTo(CaregiverLinkStatusRest.PENDING);
        softly.assertThat(pendingRest.getClient().getHasAccount()).isFalse();
        softly.assertThat(pendingRest.getCreatedAt()).isEqualTo(CREATED_AT.atOffset(ZoneOffset.UTC));
        softly.assertThat(pendingRest.getDecidedAt()).isNull();
        softly.assertThat(pendingRest.getRevokedAt()).isNull();

        softly.assertThat(revokedRest.getStatus()).isEqualTo(CaregiverLinkStatusRest.REVOKED);
        softly.assertThat(revokedRest.getClient().getHasAccount()).isTrue();
        softly.assertThat(revokedRest.getDecidedAt()).isEqualTo(DECIDED_AT.atOffset(ZoneOffset.UTC));
        softly.assertThat(revokedRest.getRevokedAt()).isEqualTo(REVOKED_AT.atOffset(ZoneOffset.UTC));
    }

    @Test
    void testToRest_givenClientCaregiverLinkAndStatusConversions_shouldMapAllFields(final SoftAssertions softly) {
        // when
        final var rest = mapper.toRest(clientLink(CaregiverLinkStatus.ACTIVE));

        // then
        softly.assertThat(rest.getId()).isEqualTo(LINK_ID);
        softly.assertThat(rest.getClientId()).isEqualTo(CLIENT_ID);
        softly.assertThat(rest.getStatus()).isEqualTo(CaregiverLinkStatusRest.ACTIVE);
        softly.assertThat(rest.getCaregiver().getId()).isEqualTo(CAREGIVER_ACCOUNT_ID);
        softly.assertThat(rest.getCaregiver().getFirstName()).isEqualTo(CAREGIVER_FIRST_NAME);
        softly.assertThat(rest.getCaregiver().getLastName()).isEqualTo(CAREGIVER_LAST_NAME);
        softly.assertThat(rest.getCaregiver().getPhone()).isEqualTo(CAREGIVER_PHONE);
        softly.assertThat(mapper.toDomain(null)).isNull();
        softly.assertThat(mapper.toDomain(CaregiverLinkStatusRest.REJECTED)).isEqualTo(CaregiverLinkStatus.REJECTED);
        softly.assertThat(mapper.toRestCaregiverLinks(List.of(caregiverLink(CaregiverLinkStatus.ACTIVE)))).hasSize(1);
        softly.assertThat(mapper.toRestClientLinks(List.of(clientLink(CaregiverLinkStatus.PENDING)))).hasSize(1);

        final var linkRest = mapper.toLinkRest(clientLink(CaregiverLinkStatus.ACTIVE));
        softly.assertThat(linkRest.getId()).isEqualTo(LINK_ID);
        softly.assertThat(linkRest.getStatus()).isEqualTo(CaregiverLinkStatusRest.ACTIVE);
        softly.assertThat(linkRest.getCaregiverFirstName()).isEqualTo(CAREGIVER_FIRST_NAME);
        softly.assertThat(linkRest.getCaregiverLastName()).isEqualTo(CAREGIVER_LAST_NAME);
        softly.assertThat(linkRest.getDecidedAt()).isEqualTo(DECIDED_AT.atOffset(ZoneOffset.UTC));
    }
}
