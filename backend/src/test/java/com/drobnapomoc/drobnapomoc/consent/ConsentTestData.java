package com.drobnapomoc.drobnapomoc.consent;

import com.drobnapomoc.drobnapomoc.consent.domain.Consent;
import com.drobnapomoc.drobnapomoc.consent.domain.ConsentPolicy;
import com.drobnapomoc.drobnapomoc.consent.domain.ConsentSource;
import com.drobnapomoc.drobnapomoc.consent.domain.ConsentType;
import org.jspecify.annotations.Nullable;

import java.time.Instant;
import java.time.LocalDate;

public final class ConsentTestData {

    public static final long CONSENT_ID = 101L;
    public static final long ACCOUNT_ID = 1L;
    public static final long CLIENT_ID = 15L;
    public static final long CONSULTANT_ID = 6L;
    public static final String POLICY_VERSION = "1.0";
    public static final LocalDate EFFECTIVE_FROM = LocalDate.of(2026, 11, 1);
    public static final String DATA_PROCESSING_CLAUSE = "Wyrażam zgodę na przetwarzanie danych osobowych (RODO).";
    public static final String CAREGIVER_CLAUSE = "Upoważniam opiekuna do składania zleceń w moim imieniu.";
    public static final Instant GIVEN_AT = Instant.parse("2026-12-01T10:00:00Z");
    public static final Instant WITHDRAWN_AT = Instant.parse("2026-12-02T10:00:00Z");

    private ConsentTestData() {
    }

    public static ConsentPolicy samplePolicy() {
        return new ConsentPolicy(POLICY_VERSION, EFFECTIVE_FROM, DATA_PROCESSING_CLAUSE, CAREGIVER_CLAUSE);
    }

    public static Consent activeDataProcessingConsent() {
        return consent(CONSENT_ID, ConsentType.DATA_PROCESSING, ConsentSource.ACCOUNT_REGISTRATION,
                ACCOUNT_ID, null, null, null);
    }

    public static Consent caregiverConsent(final @Nullable Instant withdrawnAt) {
        return consent(CONSENT_ID + 1, ConsentType.CAREGIVER_REPRESENTATION, ConsentSource.PHONE,
                ACCOUNT_ID, CLIENT_ID, CONSULTANT_ID, withdrawnAt);
    }

    public static Consent consent(
            final long id,
            final ConsentType type,
            final ConsentSource source,
            final @Nullable Long accountId,
            final @Nullable Long clientId,
            final @Nullable Long recordedBy,
            final @Nullable Instant withdrawnAt
    ) {
        return new Consent(id, type, source, accountId, clientId, recordedBy, POLICY_VERSION, GIVEN_AT, withdrawnAt);
    }
}
