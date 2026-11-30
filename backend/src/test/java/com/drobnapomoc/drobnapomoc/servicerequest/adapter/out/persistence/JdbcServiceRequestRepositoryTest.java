package com.drobnapomoc.drobnapomoc.servicerequest.adapter.out.persistence;

import com.drobnapomoc.drobnapomoc.RepositoryTest;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.NewServiceRequest;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.NotifyTarget;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.PriceEstimate;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.RequestChannel;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.ServiceRequest;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.ServiceRequestClient;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.ServiceRequestListing;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.ServiceRequestOfferView;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.ServiceRequestRecipients;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.ServiceRequestStatus;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.filter.AdminServiceRequestFilter;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.filter.AvailabilityRange;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.filter.ClientSearch;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.filter.MyServiceRequestFilter;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.filter.OpenServiceRequestFilter;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.filter.PlaceFilter;
import com.drobnapomoc.drobnapomoc.shared.domain.pagination.PageRequest;
import org.assertj.core.api.SoftAssertions;
import org.assertj.core.api.junit.jupiter.SoftAssertionsExtension;
import org.jspecify.annotations.Nullable;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.simple.JdbcClient;

import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;

@RepositoryTest
@Import({
        JdbcServiceRequestRepository.class,
        ServiceRequestRowMapper.class,
        ServiceRequestListingRowMapper.class,
        ServiceRequestOfferViewRowMapper.class,
        ServiceRequestRecipientsRowMapper.class
})
@ExtendWith(SoftAssertionsExtension.class)
class JdbcServiceRequestRepositoryTest {

    private static final PageRequest FIRST_PAGE = new PageRequest(0, PageRequest.DEFAULT_SIZE);
    private static final Instant NOW = Instant.parse("2026-11-23T11:00:00Z");
    private static final long ANNA_ID = 1L;
    private static final long NEW_REQUEST_ID = 1L;
    private static final long PRICED_REQUEST_ID = 2L;
    private static final long ACCEPTED_REQUEST_ID = 3L;
    private static final long EXPIRED_REQUEST_ID = 4L;
    private static final long MISSING_ID = 999_999L;
    private static final long HENRYK_CLIENT_ID = 3L;
    private static final OpenServiceRequestFilter NO_OPEN_FILTER =
            new OpenServiceRequestFilter(Set.of(), PlaceFilter.none(), AvailabilityRange.any());
    private static final AdminServiceRequestFilter NO_ADMIN_FILTER =
            new AdminServiceRequestFilter(Set.of(), Set.of(), PlaceFilter.none(), AvailabilityRange.any(), null, null);
    private static final String DESCRIPTION = "Cieknie kran w kuchni, trzeba wymienić uszczelkę.";

    @Autowired
    private JdbcServiceRequestRepository repository;

    @Autowired
    private JdbcClient jdbcClient;

    @Test
    void testFindRecipients_givenCaregiverRequest_shouldLoadClientAndCreatorPhones(final SoftAssertions softly) {
        // when
        final var result = repository.findRecipients(PRICED_REQUEST_ID);

        // then
        softly.assertThat(result).contains(new ServiceRequestRecipients(
                PRICED_REQUEST_ID, NotifyTarget.CAREGIVER, "+48600123457", "+48600000001",
                Instant.parse("2026-12-05T10:00:00Z")));
    }

    @Test
    void testFindRecipients_givenAnonymousRequest_shouldHaveNoCreatorPhone(final SoftAssertions softly) {
        // when
        final var result = repository.findRecipients(EXPIRED_REQUEST_ID);

        // then
        softly.assertThat(result).get().extracting(ServiceRequestRecipients::creatorPhone).isNull();
        softly.assertThat(repository.findRecipients(MISSING_ID)).isEmpty();
    }

    @Test
    void testFindById_givenSeededRequestWithPreferredWindow_shouldMapAllFields() {
        // when
        final var request = repository.findById(NEW_REQUEST_ID);

        // then
        assertThat(request).contains(new ServiceRequest(
                NEW_REQUEST_ID, 1L, ServiceRequestStatus.NEW, RequestChannel.WEB_FORM, 1L, DESCRIPTION,
                Instant.parse("2026-12-01T08:00:00Z"), Instant.parse("2026-12-01T14:00:00Z"), NotifyTarget.CLIENT,
                new ServiceRequestClient("Janina", "Nowak", "+48600123456", "ul. Lipowa", "12A", "5", "20-001", 1L),
                null, null, null, Instant.parse("2026-12-04T10:00:00Z"), ANNA_ID, null,
                Instant.parse("2026-11-20T10:00:00Z"), Instant.parse("2026-11-20T10:00:00Z")
        ));
    }

    @Test
    void testFindById_givenSeededPricedRequest_shouldMapEstimate(final SoftAssertions softly) {
        // when
        final var request = repository.findById(PRICED_REQUEST_ID);

        // then
        assertThat(request).hasValueSatisfying(priced -> {
            softly.assertThat(priced.status()).isEqualTo(ServiceRequestStatus.PRICED);
            softly.assertThat(priced.estimateMinMinor()).isEqualTo(8000L);
            softly.assertThat(priced.estimateMaxMinor()).isEqualTo(15000L);
            softly.assertThat(priced.estimatedAt()).isEqualTo(Instant.parse("2026-11-21T12:00:00Z"));
            softly.assertThat(priced.notifyTarget()).isEqualTo(NotifyTarget.CAREGIVER);
        });
    }

    @Test
    void testFindById_givenMissingId_shouldReturnEmpty() {
        assertThat(repository.findById(MISSING_ID)).isEmpty();
    }

    @Test
    void testCreate_givenAnonymousRequest_shouldStoreItAsNewWithoutOptionalFields(final SoftAssertions softly) {
        // given
        final var expiresAt = NOW.plus(Duration.ofDays(14));

        // when
        final var request = repository.create(newRequest(null, null, null, null));

        // then
        assertThat(request).satisfies(saved -> {
            softly.assertThat(saved.status()).isEqualTo(ServiceRequestStatus.NEW);
            softly.assertThat(saved.channel()).isEqualTo(RequestChannel.WEB_FORM);
            softly.assertThat(saved.client()).isEqualTo(client(null));
            softly.assertThat(saved.preferredFrom()).isNull();
            softly.assertThat(saved.preferredTo()).isNull();
            softly.assertThat(saved.estimateMinMinor()).isNull();
            softly.assertThat(saved.estimatedAt()).isNull();
            softly.assertThat(saved.createdBy()).isNull();
            softly.assertThat(saved.expiresAt()).isEqualTo(expiresAt);
            softly.assertThat(saved.createdAt()).isNotNull();
        });
    }

    @Test
    void testCreate_givenOptionalFields_shouldStoreThem(final SoftAssertions softly) {
        // given
        final var from = NOW.plus(Duration.ofDays(1));
        final var to = from.plus(Duration.ofHours(6));

        // when
        final var saved = repository.create(newRequest(ANNA_ID, from, to, "5"));

        // then
        assertThat(saved).satisfies(request -> {
            softly.assertThat(request.preferredFrom()).isEqualTo(from);
            softly.assertThat(request.preferredTo()).isEqualTo(to);
            softly.assertThat(request.createdBy()).isEqualTo(ANNA_ID);
            softly.assertThat(request.client().apartmentNumber()).isEqualTo("5");
        });
    }

    @Test
    void testCreate_givenEstimate_shouldStoreItAsPriced(final SoftAssertions softly) {
        // given
        final var request = new NewServiceRequest(
                null, client(null), 1L, DESCRIPTION, null, null, NotifyTarget.CLIENT, RequestChannel.WEB_FORM, null,
                NOW.plus(Duration.ofDays(14)), new PriceEstimate(8000L, 15000L), NOW
        );

        // when
        final var saved = repository.create(request);

        // then
        softly.assertThat(saved.status()).isEqualTo(ServiceRequestStatus.PRICED);
        softly.assertThat(saved.estimateMinMinor()).isEqualTo(8000L);
        softly.assertThat(saved.estimateMaxMinor()).isEqualTo(15000L);
        softly.assertThat(saved.estimatedAt()).isEqualTo(NOW);
    }

    @Test
    void testCreate_givenExistingClientId_shouldReuseClientRow(final SoftAssertions softly) {
        // given
        final var request = new NewServiceRequest(
                1L, null, 1L, DESCRIPTION, null, null, NotifyTarget.CAREGIVER, RequestChannel.WEB_FORM, ANNA_ID,
                NOW.plus(Duration.ofDays(14)), null, null
        );

        // when
        final var saved = repository.create(request);

        // then
        softly.assertThat(saved.clientId()).isEqualTo(1L);
        softly.assertThat(saved.client().firstName()).isEqualTo("Janina");
        softly.assertThat(saved.notifyTarget()).isEqualTo(NotifyTarget.CAREGIVER);
        softly.assertThat(repository.canManageRequest(saved.id(), ANNA_ID)).isTrue();
        softly.assertThat(repository.canManageRequest(saved.id(), 2L)).isFalse();
    }

    @Test
    void testFindByIdAndCreator_givenOwnRequest_shouldReturnIt() {
        assertThat(repository.findByIdAndCreator(NEW_REQUEST_ID, ANNA_ID)).isPresent();
    }

    @Test
    void testFindByIdAndCreator_givenSomeoneElsesRequest_shouldReturnEmpty() {
        assertThat(repository.findByIdAndCreator(ACCEPTED_REQUEST_ID, ANNA_ID)).isEmpty();
    }

    @Test
    void testFindOpen_givenNoFilter_shouldReturnOnlyNewAndPricedNotExpiredNewestFirst() {
        assertThat(openIds(NO_OPEN_FILTER)).containsExactly(PRICED_REQUEST_ID, NEW_REQUEST_ID);
    }

    @Test
    void testFindOpen_givenCategory_shouldReturnOnlyThatCategory() {
        assertThat(openIds(new OpenServiceRequestFilter(Set.of(2L), PlaceFilter.none(), AvailabilityRange.any())))
                .containsExactly(PRICED_REQUEST_ID);
    }

    @Test
    void testFindOpen_givenOnlyDistrict_shouldReturnRequestsInIt() {
        assertThat(openIds(openInPlace(new PlaceFilter(Set.of(), Set.of(2L))))).containsExactly(PRICED_REQUEST_ID);
    }

    @Test
    void testFindOpen_givenOnlyCity_shouldReturnRequestsInItsDistricts(final SoftAssertions softly) {
        softly.assertThat(openIds(openInPlace(new PlaceFilter(Set.of(1L), Set.of()))))
                .containsExactly(PRICED_REQUEST_ID, NEW_REQUEST_ID);
        softly.assertThat(openIds(openInPlace(new PlaceFilter(Set.of(2L), Set.of())))).isEmpty();
    }

    @Test
    void testFindOpen_givenAvailableFromAfterWindow_shouldKeepOnlyRequestsWithoutWindow() {
        assertThat(openIds(openAvailable(new AvailabilityRange(LocalDate.parse("2026-12-02"), null))))
                .containsExactly(PRICED_REQUEST_ID);
    }

    @Test
    void testFindOpen_givenAvailableToBeforeWindow_shouldKeepOnlyRequestsWithoutWindow() {
        assertThat(openIds(openAvailable(new AvailabilityRange(null, LocalDate.parse("2026-11-30")))))
                .containsExactly(PRICED_REQUEST_ID);
    }

    @Test
    void testFindOpen_givenSingleDayInsideWindow_shouldReturnBoth() {
        final var day = LocalDate.parse("2026-12-01");
        assertThat(openIds(openAvailable(new AvailabilityRange(day, day))))
                .containsExactly(PRICED_REQUEST_ID, NEW_REQUEST_ID);
    }

    @Test
    void testFindOpen_givenWindowEndingAfterWarsawMidnight_shouldMatchNextDay() {
        // given
        final var saved = repository.create(newRequest(
                null, Instant.parse("2026-11-30T22:00:00Z"), Instant.parse("2026-11-30T23:30:00Z"), null));

        // when
        final var ids = openIds(openAvailable(new AvailabilityRange(LocalDate.parse("2026-12-01"), null)));

        // then
        assertThat(ids).contains(saved.id());
    }

    @Test
    void testFindAccessible_givenStatusFilter_shouldReturnOnlyMatchingOwnRequests(final SoftAssertions softly) {
        // when
        final var priced = repository.findAccessible(
                ANNA_ID, new MyServiceRequestFilter(Set.of(ServiceRequestStatus.PRICED)), FIRST_PAGE);
        final var all = repository.findAccessible(ANNA_ID, new MyServiceRequestFilter(Set.of()), FIRST_PAGE);

        // then
        softly.assertThat(priced.items()).extracting(ServiceRequest::id).containsExactly(PRICED_REQUEST_ID);
        softly.assertThat(all.items()).extracting(ServiceRequest::id).containsExactly(PRICED_REQUEST_ID, NEW_REQUEST_ID);
        softly.assertThat(all.totalElements()).isEqualTo(2);
    }

    @Test
    void testFindAccessible_givenPageSizeOne_shouldReturnFirstAndTotal(final SoftAssertions softly) {
        // when
        final var page = repository.findAccessible(ANNA_ID, new MyServiceRequestFilter(Set.of()), new PageRequest(0, 1));

        // then
        softly.assertThat(page.items()).extracting(ServiceRequest::id).containsExactly(PRICED_REQUEST_ID);
        softly.assertThat(page.totalElements()).isEqualTo(2);
    }

    @Test
    void testFindAccessible_givenActiveCaregiverLink_shouldStillIncludeLinkedClientRequests() {
        // given
        final var consentId = jdbcClient.sql("""
                        INSERT INTO consent (type, source, client_id, policy_version)
                        VALUES ('CAREGIVER_REPRESENTATION', 'WEB_FORM', :clientId, '1')
                        RETURNING id
                        """)
                .param("clientId", HENRYK_CLIENT_ID)
                .query(Long.class)
                .single();
        jdbcClient.sql("""
                        INSERT INTO client_caregiver (client_id, caregiver_id, status, consent_id, decided_at)
                        VALUES (:clientId, :caregiverId, 'ACTIVE', :consentId, now())
                        """)
                .param("clientId", HENRYK_CLIENT_ID)
                .param("caregiverId", ANNA_ID)
                .param("consentId", consentId)
                .update();

        // when
        final var page = repository.findAccessible(
                ANNA_ID, new MyServiceRequestFilter(Set.of(ServiceRequestStatus.ACCEPTED)), FIRST_PAGE);

        // then
        assertThat(page.items()).extracting(ServiceRequest::id).containsExactly(ACCEPTED_REQUEST_ID);
    }

    @Test
    void testFindAll_givenNoFilter_shouldReturnAllNewestFirst() {
        assertThat(allIds(NO_ADMIN_FILTER))
                .containsExactly(ACCEPTED_REQUEST_ID, PRICED_REQUEST_ID, NEW_REQUEST_ID, EXPIRED_REQUEST_ID);
    }

    @Test
    void testFindAll_givenCityOrDistrict_shouldMatchEither() {
        assertThat(allIds(new AdminServiceRequestFilter(
                Set.of(), Set.of(), new PlaceFilter(Set.of(2L), Set.of(2L)), AvailabilityRange.any(), null, null)))
                .containsExactly(ACCEPTED_REQUEST_ID, PRICED_REQUEST_ID);
    }

    @Test
    void testFindAll_givenStatusesAndCategory_shouldCombineWithAnd() {
        assertThat(allIds(new AdminServiceRequestFilter(
                Set.of(ServiceRequestStatus.NEW, ServiceRequestStatus.ACCEPTED), Set.of(1L),
                PlaceFilter.none(), AvailabilityRange.any(), null, null)))
                .containsExactly(ACCEPTED_REQUEST_ID, NEW_REQUEST_ID, EXPIRED_REQUEST_ID);
    }

    @Test
    void testFindAll_givenClientId_shouldReturnThatClientsRequests() {
        assertThat(allIds(new AdminServiceRequestFilter(
                Set.of(), Set.of(), PlaceFilter.none(), AvailabilityRange.any(), HENRYK_CLIENT_ID, null)))
                .containsExactly(ACCEPTED_REQUEST_ID);
    }

    @Test
    void testFindAll_givenClientName_shouldMatchPartIgnoringCase(final SoftAssertions softly) {
        softly.assertThat(allIds(searchingClient("nowa"))).containsExactly(NEW_REQUEST_ID);
        softly.assertThat(allIds(searchingClient("janina now"))).containsExactly(NEW_REQUEST_ID);
    }

    @Test
    void testFindAll_givenClientPhoneWithPrefixAndSpaces_shouldMatch() {
        assertThat(allIds(searchingClient("+48 600 123 458"))).containsExactly(ACCEPTED_REQUEST_ID);
    }

    @Test
    void testFindAll_givenNameWithoutDigits_shouldNotMatchByPhone() {
        assertThat(allIds(searchingClient("Zofia"))).containsExactly(PRICED_REQUEST_ID);
    }

    @Test
    void testFindAll_givenAnonymisedClient_shouldNotMatchClientText() {
        // given
        jdbcClient.sql("UPDATE client SET anonymized_at = now() WHERE id = 1").update();

        // when / then
        assertThat(allIds(searchingClient("Janina"))).isEmpty();
    }

    @Test
    void testFindOpenById_givenOpenRequest_shouldReturnListingWithDistrict() {
        assertThat(repository.findOpenById(NEW_REQUEST_ID, NOW))
                .hasValueSatisfying(listing -> assertThat(listing.districtId()).isEqualTo(1L));
    }

    @Test
    void testFindOpenById_givenAcceptedRequest_shouldReturnEmpty() {
        assertThat(repository.findOpenById(ACCEPTED_REQUEST_ID, NOW)).isEmpty();
    }

    @Test
    void testFindOpenById_givenExpiredRequest_shouldReturnEmpty() {
        assertThat(repository.findOpenById(EXPIRED_REQUEST_ID, NOW)).isEmpty();
    }

    @Test
    void testFindOfferViewById_givenExistingAndMissingRequest_shouldReturnExpectedView(final SoftAssertions softly) {
        // when & then
        softly.assertThat(repository.findOfferViewById(NEW_REQUEST_ID)).contains(
                new ServiceRequestOfferView(NEW_REQUEST_ID, ServiceRequestStatus.NEW, Instant.parse("2026-12-04T10:00:00Z"), ANNA_ID)
        );
        softly.assertThat(repository.findOfferViewById(EXPIRED_REQUEST_ID))
                .hasValueSatisfying(view -> softly.assertThat(view.isOpen(NOW)).isFalse());
        softly.assertThat(repository.findOfferViewById(MISSING_ID)).isEmpty();
    }

    @Test
    void testMarkAccepted_givenOpenAcceptedAndExpiredRequests_shouldUpdateOnlyOpen(final SoftAssertions softly) {
        // when & then
        softly.assertThat(repository.markAccepted(NEW_REQUEST_ID, NOW)).isTrue();
        softly.assertThat(repository.findById(NEW_REQUEST_ID))
                .hasValueSatisfying(updated -> softly.assertThat(updated.status()).isEqualTo(ServiceRequestStatus.ACCEPTED));
        softly.assertThat(repository.markAccepted(ACCEPTED_REQUEST_ID, NOW)).isFalse();
        softly.assertThat(repository.markAccepted(EXPIRED_REQUEST_ID, NOW)).isFalse();
    }

    @Test
    void testChangeStatus_givenMatchingFromStatus_shouldUpdateStatus(final SoftAssertions softly) {
        // when
        final var changed = repository.changeStatus(
                ACCEPTED_REQUEST_ID, Set.of(ServiceRequestStatus.ACCEPTED), ServiceRequestStatus.IN_PROGRESS, NOW);

        // then
        softly.assertThat(changed).isTrue();
        softly.assertThat(repository.findById(ACCEPTED_REQUEST_ID))
                .hasValueSatisfying(updated -> {
                    softly.assertThat(updated.status()).isEqualTo(ServiceRequestStatus.IN_PROGRESS);
                    softly.assertThat(updated.updatedAt()).isEqualTo(NOW);
                });
    }

    @Test
    void testChangeStatus_givenOtherCurrentStatus_shouldReturnFalseAndKeepStatus(final SoftAssertions softly) {
        // when
        final var changed = repository.changeStatus(
                NEW_REQUEST_ID, Set.of(ServiceRequestStatus.ACCEPTED), ServiceRequestStatus.IN_PROGRESS, NOW);

        // then
        softly.assertThat(changed).isFalse();
        softly.assertThat(repository.findById(NEW_REQUEST_ID))
                .hasValueSatisfying(unchanged -> softly.assertThat(unchanged.status()).isEqualTo(ServiceRequestStatus.NEW));
    }

    @Test
    void testReopen_givenAcceptedRequestWithoutEstimate_shouldBecomeNewAndKeepExpiry(final SoftAssertions softly) {
        // given
        final var extendedExpiresAt = NOW.plus(Duration.ofDays(14));

        // when
        final var reopened = repository.reopen(ACCEPTED_REQUEST_ID, NOW, extendedExpiresAt);

        // then
        softly.assertThat(reopened).isTrue();
        softly.assertThat(repository.findById(ACCEPTED_REQUEST_ID))
                .hasValueSatisfying(updated -> {
                    softly.assertThat(updated.status()).isEqualTo(ServiceRequestStatus.NEW);
                    softly.assertThat(updated.expiresAt()).isEqualTo(Instant.parse("2026-12-06T10:00:00Z"));
                });
    }

    @Test
    void testReopen_givenAcceptedRequestWithEstimate_shouldBecomePriced(final SoftAssertions softly) {
        // given
        repository.markAccepted(PRICED_REQUEST_ID, NOW);

        // when
        final var reopened = repository.reopen(PRICED_REQUEST_ID, NOW, NOW.plus(Duration.ofDays(14)));

        // then
        softly.assertThat(reopened).isTrue();
        softly.assertThat(repository.findById(PRICED_REQUEST_ID))
                .hasValueSatisfying(updated -> softly.assertThat(updated.status()).isEqualTo(ServiceRequestStatus.PRICED));
    }

    @Test
    void testReopen_givenExpiredAcceptedRequest_shouldExtendExpiry(final SoftAssertions softly) {
        // given
        final var afterExpiry = Instant.parse("2026-12-10T10:00:00Z");
        final var extendedExpiresAt = afterExpiry.plus(Duration.ofDays(14));

        // when
        final var reopened = repository.reopen(ACCEPTED_REQUEST_ID, afterExpiry, extendedExpiresAt);

        // then
        softly.assertThat(reopened).isTrue();
        softly.assertThat(repository.findById(ACCEPTED_REQUEST_ID))
                .hasValueSatisfying(updated -> {
                    softly.assertThat(updated.status()).isEqualTo(ServiceRequestStatus.NEW);
                    softly.assertThat(updated.expiresAt()).isEqualTo(extendedExpiresAt);
                });
    }

    @Test
    void testReopen_givenOpenRequest_shouldReturnFalse() {
        // when
        final var reopened = repository.reopen(PRICED_REQUEST_ID, NOW, NOW.plus(Duration.ofDays(14)));

        // then
        assertThat(reopened).isFalse();
    }

    @Test
    void testCancel_givenOpenRequest_shouldStoreCancellationWithReason(final SoftAssertions softly) {
        // when
        final var cancelled = repository.cancel(NEW_REQUEST_ID, "Usterkę naprawił sąsiad.", NOW);

        // then
        softly.assertThat(cancelled).isTrue();
        softly.assertThat(repository.findById(NEW_REQUEST_ID)).hasValueSatisfying(updated -> {
            softly.assertThat(updated.status()).isEqualTo(ServiceRequestStatus.CANCELLED);
            softly.assertThat(updated.cancelReason()).isEqualTo("Usterkę naprawił sąsiad.");
            softly.assertThat(updated.updatedAt()).isEqualTo(NOW);
        });
    }

    @Test
    void testCancel_givenAcceptedRequest_shouldReturnFalse() {
        // when & then
        assertThat(repository.cancel(ACCEPTED_REQUEST_ID, "Usterkę naprawił sąsiad.", NOW)).isFalse();
    }

    @Test
    void testExpireOverdue_givenRequestsInVariousStates_shouldExpireOnlyOverdueOpenOnes(final SoftAssertions softly) {
        // when
        final var expired = repository.expireOverdue(NOW);

        // then
        softly.assertThat(expired).containsExactly(EXPIRED_REQUEST_ID);
        softly.assertThat(repository.findById(EXPIRED_REQUEST_ID))
                .hasValueSatisfying(updated -> softly.assertThat(updated.status()).isEqualTo(ServiceRequestStatus.EXPIRED));
        softly.assertThat(repository.findById(NEW_REQUEST_ID))
                .hasValueSatisfying(open -> softly.assertThat(open.status()).isEqualTo(ServiceRequestStatus.NEW));
        softly.assertThat(repository.findById(ACCEPTED_REQUEST_ID))
                .hasValueSatisfying(accepted -> softly.assertThat(accepted.status()).isEqualTo(ServiceRequestStatus.ACCEPTED));
    }

    private static ServiceRequestClient client(final @Nullable String apartmentNumber) {
        return new ServiceRequestClient("Janina", "Nowak", "+48600123456", "ul. Lipowa", "12A", apartmentNumber, "20-001", 1L);
    }

    private List<Long> openIds(final OpenServiceRequestFilter filter) {
        return repository.findOpen(filter, NOW, FIRST_PAGE).items().stream().map(ServiceRequestListing::id).toList();
    }

    private List<Long> allIds(final AdminServiceRequestFilter filter) {
        return repository.findAll(filter, FIRST_PAGE).items().stream().map(ServiceRequest::id).toList();
    }

    private static OpenServiceRequestFilter openInPlace(final PlaceFilter place) {
        return new OpenServiceRequestFilter(Set.of(), place, AvailabilityRange.any());
    }

    private static OpenServiceRequestFilter openAvailable(final AvailabilityRange availability) {
        return new OpenServiceRequestFilter(Set.of(), PlaceFilter.none(), availability);
    }

    private static AdminServiceRequestFilter searchingClient(final String text) {
        return new AdminServiceRequestFilter(
                Set.of(), Set.of(), PlaceFilter.none(), AvailabilityRange.any(), null, new ClientSearch(text));
    }

    private static NewServiceRequest newRequest(
            final @Nullable Long createdBy,
            final @Nullable Instant preferredFrom,
            final @Nullable Instant preferredTo,
            final @Nullable String apartmentNumber
    ) {
        return new NewServiceRequest(
                null, client(apartmentNumber), 1L, DESCRIPTION, preferredFrom, preferredTo,
                NotifyTarget.CLIENT, RequestChannel.WEB_FORM, createdBy, NOW.plus(Duration.ofDays(14)), null, null
        );
    }
}
