package com.drobnapomoc.drobnapomoc.contractor.adapter.out.persistence;

import com.drobnapomoc.drobnapomoc.contractor.application.port.out.ContractorProfileRepository;
import com.drobnapomoc.drobnapomoc.contractor.domain.AdminContractorProfile;
import com.drobnapomoc.drobnapomoc.contractor.domain.ContractorApplication;
import com.drobnapomoc.drobnapomoc.contractor.domain.ContractorProfile;
import com.drobnapomoc.drobnapomoc.contractor.domain.ContractorVerificationStatus;
import com.drobnapomoc.drobnapomoc.contractor.domain.exception.ContractorApplicationAlreadyExistsException;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import java.sql.Types;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.Set;

import static com.drobnapomoc.drobnapomoc.shared.mapping.MappingTool.toOffsetDateTime;

@Repository
@RequiredArgsConstructor
class JdbcContractorProfileRepository implements ContractorProfileRepository {

    private static final String PROFILE_COLUMNS = """
            p.account_id, p.verification_status, p.bio, p.application_note, p.rejection_reason,
            p.verified_by, p.verified_at, p.submitted_at,
            ARRAY(SELECT cc.category_id FROM contractor_category cc WHERE cc.contractor_id = p.account_id ORDER BY cc.category_id) AS category_ids,
            ARRAY(SELECT cd.district_id FROM contractor_district cd WHERE cd.contractor_id = p.account_id ORDER BY cd.district_id) AS district_ids
            """;

    private static final String SELECT_PROFILE_BY_ACCOUNT_ID_SQL =
            "SELECT " + PROFILE_COLUMNS + "FROM contractor_profile p WHERE p.account_id = :accountId";

    private static final String SELECT_ADMIN_PROFILE =
            "SELECT a.email, a.first_name, a.last_name, a.phone, " + PROFILE_COLUMNS
                    + "FROM contractor_profile p JOIN account a ON a.id = p.account_id ";

    private static final String OLDEST_FIRST = "ORDER BY p.submitted_at ASC, p.account_id ASC";

    private static final String SELECT_ADMIN_BY_ACCOUNT_ID_SQL =
            SELECT_ADMIN_PROFILE + "WHERE p.account_id = :accountId";
    private static final String SELECT_ALL_ADMIN_SQL =
            SELECT_ADMIN_PROFILE + OLDEST_FIRST;
    private static final String SELECT_ALL_ADMIN_BY_STATUS_SQL =
            SELECT_ADMIN_PROFILE + "WHERE p.verification_status = CAST(:status AS contractor_verification_status) " + OLDEST_FIRST;

    private static final String INSERT_APPLICATION_SQL = """
            INSERT INTO contractor_profile (account_id, verification_status, bio, application_note, submitted_at)
            VALUES (:accountId, 'PENDING', :bio, :applicationNote, :submittedAt)
            """;

    private static final String RESUBMIT_APPLICATION_SQL = """
            UPDATE contractor_profile
            SET verification_status = 'PENDING',
                bio = :bio,
                application_note = :applicationNote,
                rejection_reason = NULL,
                verified_by = NULL,
                verified_at = NULL,
                submitted_at = :submittedAt
            WHERE account_id = :accountId
              AND verification_status = 'REJECTED'
            """;

    private static final String UPDATE_BIO_SQL =
            "UPDATE contractor_profile SET bio = :bio WHERE account_id = :accountId";

    private static final String DELETE_CATEGORIES_SQL =
            "DELETE FROM contractor_category WHERE contractor_id = :accountId";

    private static final String INSERT_CATEGORIES_SQL = """
            INSERT INTO contractor_category (contractor_id, category_id)
            SELECT :accountId, category_id
            FROM unnest(CAST(:categoryIds AS bigint[])) AS category_id
            """;

    private static final String DELETE_DISTRICTS_SQL =
            "DELETE FROM contractor_district WHERE contractor_id = :accountId";

    private static final String INSERT_DISTRICTS_SQL = """
            INSERT INTO contractor_district (contractor_id, district_id)
            SELECT :accountId, district_id
            FROM unnest(CAST(:districtIds AS bigint[])) AS district_id
            """;

    private static final String APPROVE_SQL = """
            UPDATE contractor_profile
            SET verification_status = 'APPROVED',
                rejection_reason = NULL,
                verified_by = :verifiedBy,
                verified_at = :verifiedAt
            WHERE account_id = :accountId
              AND verification_status IN ('PENDING', 'SUSPENDED')
            """;

    private static final String REJECT_SQL = """
            UPDATE contractor_profile
            SET verification_status = 'REJECTED',
                rejection_reason = :rejectionReason,
                verified_by = :verifiedBy,
                verified_at = :verifiedAt
            WHERE account_id = :accountId
              AND verification_status = 'PENDING'
            """;

    private static final String SUSPEND_SQL = """
            UPDATE contractor_profile
            SET verification_status = 'SUSPENDED',
                rejection_reason = NULL,
                verified_by = :verifiedBy,
                verified_at = :verifiedAt
            WHERE account_id = :accountId
              AND verification_status = 'APPROVED'
            """;

    private static final String PARAM_ACCOUNT_ID = "accountId";
    private static final String PARAM_BIO = "bio";
    private static final String PARAM_APPLICATION_NOTE = "applicationNote";
    private static final String PARAM_SUBMITTED_AT = "submittedAt";
    private static final String PARAM_VERIFIED_BY = "verifiedBy";
    private static final String PARAM_VERIFIED_AT = "verifiedAt";

    private final JdbcClient jdbcClient;
    private final ContractorProfileRowMapper contractorProfileRowMapper;
    private final AdminContractorProfileRowMapper adminContractorProfileRowMapper;

    @Override
    public Optional<ContractorProfile> findByAccountId(final long accountId) {
        return jdbcClient.sql(SELECT_PROFILE_BY_ACCOUNT_ID_SQL)
                .param(PARAM_ACCOUNT_ID, accountId)
                .query(contractorProfileRowMapper)
                .optional();
    }

    @Override
    public Optional<AdminContractorProfile> findAdminByAccountId(final long accountId) {
        return jdbcClient.sql(SELECT_ADMIN_BY_ACCOUNT_ID_SQL)
                .param(PARAM_ACCOUNT_ID, accountId)
                .query(adminContractorProfileRowMapper)
                .optional();
    }

    @Override
    public List<AdminContractorProfile> findAllAdmin(final @Nullable ContractorVerificationStatus status) {
        if (status == null) {
            return jdbcClient.sql(SELECT_ALL_ADMIN_SQL)
                    .query(adminContractorProfileRowMapper)
                    .list();
        }
        return jdbcClient.sql(SELECT_ALL_ADMIN_BY_STATUS_SQL)
                .param("status", status.name())
                .query(adminContractorProfileRowMapper)
                .list();
    }

    @Override
    public ContractorProfile createApplication(final ContractorApplication application) {
        try {
            jdbcClient.sql(INSERT_APPLICATION_SQL)
                    .param(PARAM_ACCOUNT_ID, application.accountId())
                    .param(PARAM_BIO, application.bio(), Types.VARCHAR)
                    .param(PARAM_APPLICATION_NOTE, application.applicationNote(), Types.VARCHAR)
                    .param(PARAM_SUBMITTED_AT, toOffsetDateTime(application.submittedAt()), Types.TIMESTAMP_WITH_TIMEZONE)
                    .update();
        } catch (final DuplicateKeyException ex) {
            throw new ContractorApplicationAlreadyExistsException(application.accountId());
        }
        return findByAccountId(application.accountId())
                .orElseThrow(() -> new IllegalStateException("Stored contractor profile not found: " + application.accountId()));
    }

    @Override
    public boolean resubmitApplication(final ContractorApplication application) {
        final var updated = jdbcClient.sql(RESUBMIT_APPLICATION_SQL)
                .param(PARAM_ACCOUNT_ID, application.accountId())
                .param(PARAM_BIO, application.bio(), Types.VARCHAR)
                .param(PARAM_APPLICATION_NOTE, application.applicationNote(), Types.VARCHAR)
                .param(PARAM_SUBMITTED_AT, toOffsetDateTime(application.submittedAt()), Types.TIMESTAMP_WITH_TIMEZONE)
                .update();
        return updated > 0;
    }

    @Override
    @Transactional
    public ContractorProfile updateProfile(
            final long accountId,
            final @Nullable String bio,
            final Set<Long> categoryIds,
            final Set<Long> districtIds
    ) {
        jdbcClient.sql(UPDATE_BIO_SQL)
                .param(PARAM_ACCOUNT_ID, accountId)
                .param(PARAM_BIO, bio, Types.VARCHAR)
                .update();

        jdbcClient.sql(DELETE_CATEGORIES_SQL)
                .param(PARAM_ACCOUNT_ID, accountId)
                .update();
        if (!categoryIds.isEmpty()) {
            jdbcClient.sql(INSERT_CATEGORIES_SQL)
                    .param(PARAM_ACCOUNT_ID, accountId)
                    .param("categoryIds", categoryIds.toArray(Long[]::new))
                    .update();
        }

        jdbcClient.sql(DELETE_DISTRICTS_SQL)
                .param(PARAM_ACCOUNT_ID, accountId)
                .update();
        if (!districtIds.isEmpty()) {
            jdbcClient.sql(INSERT_DISTRICTS_SQL)
                    .param(PARAM_ACCOUNT_ID, accountId)
                    .param("districtIds", districtIds.toArray(Long[]::new))
                    .update();
        }

        return findByAccountId(accountId)
                .orElseThrow(() -> new IllegalStateException("Updated contractor profile not found: " + accountId));
    }

    @Override
    public boolean approve(final long accountId, final long verifiedBy, final Instant verifiedAt) {
        final var updated = jdbcClient.sql(APPROVE_SQL)
                .param(PARAM_ACCOUNT_ID, accountId)
                .param(PARAM_VERIFIED_BY, verifiedBy)
                .param(PARAM_VERIFIED_AT, toOffsetDateTime(verifiedAt), Types.TIMESTAMP_WITH_TIMEZONE)
                .update();
        return updated > 0;
    }

    @Override
    public boolean reject(
            final long accountId,
            final String rejectionReason,
            final long verifiedBy,
            final Instant verifiedAt
    ) {
        final var updated = jdbcClient.sql(REJECT_SQL)
                .param(PARAM_ACCOUNT_ID, accountId)
                .param("rejectionReason", rejectionReason)
                .param(PARAM_VERIFIED_BY, verifiedBy)
                .param(PARAM_VERIFIED_AT, toOffsetDateTime(verifiedAt), Types.TIMESTAMP_WITH_TIMEZONE)
                .update();
        return updated > 0;
    }

    @Override
    public boolean suspend(final long accountId, final long verifiedBy, final Instant verifiedAt) {
        final var updated = jdbcClient.sql(SUSPEND_SQL)
                .param(PARAM_ACCOUNT_ID, accountId)
                .param(PARAM_VERIFIED_BY, verifiedBy)
                .param(PARAM_VERIFIED_AT, toOffsetDateTime(verifiedAt), Types.TIMESTAMP_WITH_TIMEZONE)
                .update();
        return updated > 0;
    }
}
