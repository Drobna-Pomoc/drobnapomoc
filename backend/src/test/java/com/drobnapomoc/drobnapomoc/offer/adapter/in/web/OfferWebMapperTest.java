package com.drobnapomoc.drobnapomoc.offer.adapter.in.web;

import com.drobnapomoc.drobnapomoc.api.model.CreateOfferInputRest;
import com.drobnapomoc.drobnapomoc.api.model.DecisionChannelRest;
import com.drobnapomoc.drobnapomoc.api.model.OfferStatusRest;
import com.drobnapomoc.drobnapomoc.offer.domain.Offer;
import com.drobnapomoc.drobnapomoc.offer.domain.OfferContractor;
import com.drobnapomoc.drobnapomoc.offer.domain.OfferStatus;
import com.drobnapomoc.drobnapomoc.shared.domain.DecisionChannel;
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
import java.util.Arrays;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

@ExtendWith(SoftAssertionsExtension.class)
class OfferWebMapperTest {

    private final OfferWebMapper mapper = Mappers.getMapper(OfferWebMapper.class);

    @Test
    void testToCommand_givenCreateOfferInput_shouldMapFieldsAndConvertOffsetToInstant(final SoftAssertions softly) {
        // given
        final var proposedStart = OffsetDateTime.of(2026, 12, 1, 10, 0, 0, 0, ZoneOffset.ofHours(1));
        final var input = new CreateOfferInputRest(12000L, proposedStart)
                .estimatedDurationMinutes(60)
                .message("Mam uszczelki");

        // when
        final var command = mapper.toCommand(1024L, input);

        // then
        softly.assertThat(command.serviceRequestId()).isEqualTo(1024L);
        softly.assertThat(command.priceMinor()).isEqualTo(12000L);
        softly.assertThat(command.proposedStart()).isEqualTo(Instant.parse("2026-12-01T09:00:00Z"));
        softly.assertThat(command.estimatedDurationMinutes()).isEqualTo(60);
        softly.assertThat(command.message()).isEqualTo("Mam uszczelki");
    }

    @Test
    void testToRest_givenFullOffer_shouldMapAllFieldsInUtc(final SoftAssertions softly) {
        // given
        final var proposedStart = Instant.parse("2026-12-01T09:00:00Z");
        final var submittedAt = Instant.parse("2026-11-28T15:30:00Z");
        final var decidedAt = Instant.parse("2026-11-28T16:15:00Z");
        final var offer = new Offer(
                512L,
                1024L,
                new OfferContractor(42L, "Czesław", "Fachowiec"),
                12000L,
                proposedStart,
                60,
                "Mogę przyjechać",
                OfferStatus.ACCEPTED,
                submittedAt,
                decidedAt,
                DecisionChannel.APP
        );

        // when
        final var rest = mapper.toRest(offer);

        // then
        softly.assertThat(rest.getId()).isEqualTo(512L);
        softly.assertThat(rest.getServiceRequestId()).isEqualTo(1024L);
        softly.assertThat(rest.getContractor().getId()).isEqualTo(42L);
        softly.assertThat(rest.getContractor().getFirstName()).isEqualTo("Czesław");
        softly.assertThat(rest.getContractor().getLastName()).isEqualTo("Fachowiec");
        softly.assertThat(rest.getPriceMinor()).isEqualTo(12000L);
        softly.assertThat(rest.getProposedStart()).isEqualTo(OffsetDateTime.ofInstant(proposedStart, ZoneOffset.UTC));
        softly.assertThat(rest.getEstimatedDurationMinutes()).isEqualTo(60);
        softly.assertThat(rest.getMessage()).isEqualTo("Mogę przyjechać");
        softly.assertThat(rest.getStatus()).isEqualTo(OfferStatusRest.ACCEPTED);
        softly.assertThat(rest.getSubmittedAt()).isEqualTo(OffsetDateTime.ofInstant(submittedAt, ZoneOffset.UTC));
        softly.assertThat(rest.getDecidedAt()).isEqualTo(OffsetDateTime.ofInstant(decidedAt, ZoneOffset.UTC));
        softly.assertThat(rest.getDecidedVia()).isEqualTo(DecisionChannelRest.APP);
    }

    @Test
    void testToRestOffers_givenList_shouldMapAllItems() {
        // given
        final var offer = new Offer(
                1L, 10L, new OfferContractor(42L, "Jan", "Nowak"), 8000L,
                Instant.parse("2026-12-01T09:00:00Z"), null, null, OfferStatus.SUBMITTED,
                Instant.parse("2026-11-28T10:00:00Z"), null, null
        );

        // when
        final var mapped = mapper.toRestOffers(List.of(offer));

        // then
        assertThat(mapped).hasSize(1);
    }

    @ParameterizedTest
    @EnumSource(OfferStatus.class)
    void testToRest_givenOfferStatus_shouldMatchGeneratedRestEnum(final OfferStatus status) {
        // when
        final var mapped = mapper.toRest(status);

        // then
        assertThat(mapped).isEqualTo(OfferStatusRest.valueOf(status.name()));
    }

    @ParameterizedTest
    @EnumSource(OfferStatusRest.class)
    void testToDomain_givenOfferStatusRest_shouldMatchDomainEnum(final OfferStatusRest status) {
        // when
        final var mapped = mapper.toDomain(status);

        // then
        assertThat(mapped).isEqualTo(OfferStatus.valueOf(status.name()));
    }

    @ParameterizedTest
    @EnumSource(DecisionChannel.class)
    void testToRest_givenDecisionChannel_shouldMatchGeneratedRestEnum(final DecisionChannel channel) {
        // when
        final var mapped = mapper.toRest(channel);

        // then
        assertThat(mapped).isEqualTo(DecisionChannelRest.valueOf(channel.name()));
    }

    @Test
    void testEnums_givenDomainAndGeneratedRestEnums_shouldStayInSync(final SoftAssertions softly) {
        // given
        final var domainStatuses = Arrays.stream(OfferStatus.values()).map(Enum::name).toList();
        final var restStatuses = Arrays.stream(OfferStatusRest.values()).map(Enum::name).toList();
        final var domainChannels = Arrays.stream(DecisionChannel.values()).map(Enum::name).toList();
        final var restChannels = Arrays.stream(DecisionChannelRest.values()).map(Enum::name).toList();

        // when & then
        softly.assertThat(domainStatuses).containsExactlyInAnyOrderElementsOf(restStatuses);
        softly.assertThat(domainChannels).containsExactlyInAnyOrderElementsOf(restChannels);
    }

    @Test
    void testNullableMappings_givenNullInput_shouldReturnNull(final SoftAssertions softly) {
        // when & then
        softly.assertThat(mapper.toDomain(null)).isNull();
        softly.assertThat(mapper.toRest((DecisionChannel) null)).isNull();
    }
}
