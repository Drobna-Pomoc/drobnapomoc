package com.drobnapomoc.drobnapomoc.caregiver;

import com.drobnapomoc.drobnapomoc.caregiver.domain.CaregiverClient;
import com.drobnapomoc.drobnapomoc.caregiver.domain.CaregiverClientLink;
import com.drobnapomoc.drobnapomoc.caregiver.domain.CaregiverLinkStatus;
import com.drobnapomoc.drobnapomoc.caregiver.domain.CaregiverSummary;
import com.drobnapomoc.drobnapomoc.caregiver.domain.ClientCaregiverLink;
import org.jspecify.annotations.Nullable;

import java.time.Instant;

public final class CaregiverTestData {

    public static final long LINK_ID = 42L;
    public static final long CLIENT_ID = 15L;
    public static final long CAREGIVER_ACCOUNT_ID = 2L;
    public static final long SENIOR_ACCOUNT_ID = 10L;
    public static final long DISTRICT_ID = 1L;
    public static final long UPDATED_DISTRICT_ID = 2L;
    public static final String SENIOR_FIRST_NAME = "Janina";
    public static final String SENIOR_LAST_NAME = "Nowak";
    public static final String SENIOR_PHONE = "+48600987654";
    public static final String STREET = "ul. Lipowa";
    public static final String HOUSE_NUMBER = "12A";
    public static final String APARTMENT_NUMBER = "5";
    public static final String POSTAL_CODE = "20-001";
    public static final String CAREGIVER_FIRST_NAME = "Barbara";
    public static final String CAREGIVER_LAST_NAME = "Opiekun";
    public static final String CAREGIVER_PHONE = "+48600000002";
    public static final Instant CREATED_AT = Instant.parse("2026-11-29T18:00:00Z");
    public static final Instant DECIDED_AT = Instant.parse("2026-11-29T18:10:00Z");
    public static final Instant REVOKED_AT = Instant.parse("2026-12-01T10:00:00Z");

    private CaregiverTestData() {
    }

    public static CaregiverClient client(final @Nullable Long accountId, final @Nullable String apartmentNumber) {
        return new CaregiverClient(
                CLIENT_ID, accountId, SENIOR_FIRST_NAME, SENIOR_LAST_NAME, SENIOR_PHONE,
                STREET, HOUSE_NUMBER, apartmentNumber, POSTAL_CODE, DISTRICT_ID
        );
    }

    public static CaregiverSummary caregiverSummary() {
        return new CaregiverSummary(CAREGIVER_ACCOUNT_ID, CAREGIVER_FIRST_NAME, CAREGIVER_LAST_NAME, CAREGIVER_PHONE);
    }

    public static CaregiverSummary seniorAccountSummary() {
        return new CaregiverSummary(SENIOR_ACCOUNT_ID, SENIOR_FIRST_NAME, SENIOR_LAST_NAME, SENIOR_PHONE);
    }

    public static CaregiverClientLink caregiverLink(final CaregiverLinkStatus status) {
        return switch (status) {
            case PENDING -> new CaregiverClientLink(
                    LINK_ID, CLIENT_ID, status, client(null, APARTMENT_NUMBER), CREATED_AT, null, null);
            case ACTIVE -> new CaregiverClientLink(
                    LINK_ID, CLIENT_ID, status, client(SENIOR_ACCOUNT_ID, APARTMENT_NUMBER), CREATED_AT, DECIDED_AT, null);
            case REJECTED -> new CaregiverClientLink(
                    LINK_ID, CLIENT_ID, status, client(null, APARTMENT_NUMBER), CREATED_AT, DECIDED_AT, null);
            case REVOKED -> new CaregiverClientLink(
                    LINK_ID, CLIENT_ID, status, client(SENIOR_ACCOUNT_ID, APARTMENT_NUMBER), CREATED_AT, DECIDED_AT, REVOKED_AT);
        };
    }

    public static ClientCaregiverLink clientLink(final CaregiverLinkStatus status) {
        return switch (status) {
            case PENDING -> new ClientCaregiverLink(
                    LINK_ID, CLIENT_ID, status, caregiverSummary(), CREATED_AT, null, null);
            case ACTIVE, REJECTED -> new ClientCaregiverLink(
                    LINK_ID, CLIENT_ID, status, caregiverSummary(), CREATED_AT, DECIDED_AT, null);
            case REVOKED -> new ClientCaregiverLink(
                    LINK_ID, CLIENT_ID, status, caregiverSummary(), CREATED_AT, DECIDED_AT, REVOKED_AT);
        };
    }
}
