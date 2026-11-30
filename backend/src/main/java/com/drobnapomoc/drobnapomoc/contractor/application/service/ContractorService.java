package com.drobnapomoc.drobnapomoc.contractor.application.service;

import com.drobnapomoc.drobnapomoc.contractor.application.command.SubmitContractorApplicationCommand;
import com.drobnapomoc.drobnapomoc.contractor.application.command.UpdateContractorProfileCommand;
import com.drobnapomoc.drobnapomoc.contractor.application.port.in.ApproveContractorUseCase;
import com.drobnapomoc.drobnapomoc.contractor.application.port.in.ContractorApprovalUseCase;
import com.drobnapomoc.drobnapomoc.contractor.application.port.in.GetContractorProfileUseCase;
import com.drobnapomoc.drobnapomoc.contractor.application.port.in.GetMyContractorProfileUseCase;
import com.drobnapomoc.drobnapomoc.contractor.application.port.in.ListContractorProfilesUseCase;
import com.drobnapomoc.drobnapomoc.contractor.application.port.in.RejectContractorUseCase;
import com.drobnapomoc.drobnapomoc.contractor.application.port.in.SubmitContractorApplicationUseCase;
import com.drobnapomoc.drobnapomoc.contractor.application.port.in.SuspendContractorUseCase;
import com.drobnapomoc.drobnapomoc.contractor.application.port.in.UpdateMyContractorProfileUseCase;
import com.drobnapomoc.drobnapomoc.contractor.application.port.out.ContractorAccountRolePort;
import com.drobnapomoc.drobnapomoc.contractor.application.port.out.ContractorDictionaryPort;
import com.drobnapomoc.drobnapomoc.contractor.application.port.out.ContractorProfileRepository;
import com.drobnapomoc.drobnapomoc.contractor.domain.AdminContractorProfile;
import com.drobnapomoc.drobnapomoc.contractor.domain.ContractorApplication;
import com.drobnapomoc.drobnapomoc.contractor.domain.ContractorProfile;
import com.drobnapomoc.drobnapomoc.contractor.domain.ContractorVerificationStatus;
import com.drobnapomoc.drobnapomoc.contractor.domain.exception.ContractorApplicationAlreadyExistsException;
import com.drobnapomoc.drobnapomoc.contractor.domain.exception.ContractorProfileNotApprovedException;
import com.drobnapomoc.drobnapomoc.contractor.domain.exception.ContractorProfileNotFoundException;
import com.drobnapomoc.drobnapomoc.contractor.domain.exception.ContractorValidationException;
import com.drobnapomoc.drobnapomoc.contractor.domain.exception.InvalidVerificationTransitionException;
import com.drobnapomoc.drobnapomoc.shared.domain.CurrentUserProvider;
import com.drobnapomoc.drobnapomoc.shared.domain.exception.FieldViolation;
import com.drobnapomoc.drobnapomoc.shared.domain.pagination.Page;
import com.drobnapomoc.drobnapomoc.shared.domain.pagination.PageRequest;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
class ContractorService implements
        SubmitContractorApplicationUseCase,
        GetMyContractorProfileUseCase,
        UpdateMyContractorProfileUseCase,
        ListContractorProfilesUseCase,
        GetContractorProfileUseCase,
        ApproveContractorUseCase,
        RejectContractorUseCase,
        SuspendContractorUseCase,
        ContractorApprovalUseCase {

    static final int BIO_MAX_LENGTH = 2000;
    static final int APPLICATION_NOTE_MAX_LENGTH = 2000;
    static final int REJECTION_REASON_MAX_LENGTH = 1000;

    static final String BIO_TOO_LONG = "Opis nie może przekraczać 2000 znaków.";
    static final String APPLICATION_NOTE_TOO_LONG = "Notatka do wniosku nie może przekraczać 2000 znaków.";
    static final String REASON_EMPTY = "Powód odrzucenia nie może być pusty.";
    static final String REASON_TOO_LONG = "Powód odrzucenia nie może przekraczać 1000 znaków.";
    static final String CATEGORY_NOT_FOUND = "Wybrana kategoria nie istnieje lub jest nieaktywna.";
    static final String DISTRICT_NOT_FOUND = "Wybrana dzielnica nie istnieje.";

    private static final String FIELD_BIO = "bio";
    private static final String FIELD_APPLICATION_NOTE = "applicationNote";
    private static final String FIELD_CATEGORY_IDS = "categoryIds";
    private static final String FIELD_DISTRICT_IDS = "districtIds";
    private static final String FIELD_REASON = "reason";

    private final ContractorProfileRepository repository;
    private final ContractorAccountRolePort accountRolePort;
    private final ContractorDictionaryPort dictionaryPort;
    private final CurrentUserProvider currentUserProvider;
    private final Clock clock;

    @Override
    @Transactional
    public ContractorProfile submitApplication(final SubmitContractorApplicationCommand command) {
        final var accountId = currentUserProvider.require().id();
        final var bio = normalizeOptional(command.bio());
        final var applicationNote = normalizeOptional(command.applicationNote());

        final var violations = new ArrayList<FieldViolation>();
        if (bio != null && bio.length() > BIO_MAX_LENGTH) {
            violations.add(new FieldViolation(FIELD_BIO, BIO_TOO_LONG));
        }
        if (applicationNote != null && applicationNote.length() > APPLICATION_NOTE_MAX_LENGTH) {
            violations.add(new FieldViolation(FIELD_APPLICATION_NOTE, APPLICATION_NOTE_TOO_LONG));
        }
        if (!violations.isEmpty()) {
            throw new ContractorValidationException(violations);
        }

        final var application = new ContractorApplication(accountId, bio, applicationNote, clock.instant());
        final var existing = repository.findByAccountId(accountId);
        if (existing.isEmpty()) {
            return repository.createApplication(application);
        }

        if (!existing.get().canResubmit()) {
            throw new ContractorApplicationAlreadyExistsException(accountId);
        }
        if (!repository.resubmitApplication(application)) {
            throw new ContractorApplicationAlreadyExistsException(accountId);
        }
        return requireProfile(accountId);
    }

    @Override
    @Transactional(readOnly = true)
    public ContractorProfile getMine() {
        final var accountId = currentUserProvider.require().id();
        return requireProfile(accountId);
    }

    @Override
    @Transactional
    public ContractorProfile updateMine(final UpdateContractorProfileCommand command) {
        final var accountId = currentUserProvider.require().id();
        final var existing = requireProfile(accountId);
        if (!existing.isApproved()) {
            throw new ContractorProfileNotApprovedException(accountId);
        }

        final var bio = normalizeOptional(command.bio());
        final var violations = new ArrayList<FieldViolation>();
        if (bio != null && bio.length() > BIO_MAX_LENGTH) {
            violations.add(new FieldViolation(FIELD_BIO, BIO_TOO_LONG));
        }
        if (command.categoryIds().stream().anyMatch(id -> !dictionaryPort.activeCategoryExists(id))) {
            violations.add(new FieldViolation(FIELD_CATEGORY_IDS, CATEGORY_NOT_FOUND));
        }
        if (command.districtIds().stream().anyMatch(id -> !dictionaryPort.districtExists(id))) {
            violations.add(new FieldViolation(FIELD_DISTRICT_IDS, DISTRICT_NOT_FOUND));
        }
        if (!violations.isEmpty()) {
            throw new ContractorValidationException(violations);
        }

        return repository.updateProfile(accountId, bio, command.categoryIds(), command.districtIds());
    }

    @Override
    @Transactional(readOnly = true)
    public Page<AdminContractorProfile> listAll(final @Nullable ContractorVerificationStatus status, final PageRequest page) {
        return repository.findAllAdmin(status, page);
    }

    @Override
    @Transactional(readOnly = true)
    public AdminContractorProfile get(final long accountId) {
        return requireAdminProfile(accountId);
    }

    @Override
    @Transactional
    public AdminContractorProfile approve(final long accountId) {
        final var verifierId = currentUserProvider.require().id();
        final var existing = requireProfile(accountId);
        if (!existing.canBeApproved()) {
            throw new InvalidVerificationTransitionException(
                    accountId, existing.verificationStatus(), ContractorVerificationStatus.APPROVED
            );
        }
        if (!repository.approve(accountId, verifierId, clock.instant())) {
            throw new InvalidVerificationTransitionException(
                    accountId, existing.verificationStatus(), ContractorVerificationStatus.APPROVED
            );
        }
        accountRolePort.grantContractorRole(accountId);
        return requireAdminProfile(accountId);
    }

    @Override
    @Transactional
    public AdminContractorProfile reject(final long accountId, final String reason) {
        final var verifierId = currentUserProvider.require().id();
        final var trimmedReason = reason.trim();
        if (trimmedReason.isEmpty()) {
            throw new ContractorValidationException(List.of(new FieldViolation(FIELD_REASON, REASON_EMPTY)));
        }
        if (trimmedReason.length() > REJECTION_REASON_MAX_LENGTH) {
            throw new ContractorValidationException(List.of(new FieldViolation(FIELD_REASON, REASON_TOO_LONG)));
        }

        final var existing = requireProfile(accountId);
        if (!existing.canBeRejected()) {
            throw new InvalidVerificationTransitionException(
                    accountId, existing.verificationStatus(), ContractorVerificationStatus.REJECTED
            );
        }
        if (!repository.reject(accountId, trimmedReason, verifierId, clock.instant())) {
            throw new InvalidVerificationTransitionException(
                    accountId, existing.verificationStatus(), ContractorVerificationStatus.REJECTED
            );
        }
        return requireAdminProfile(accountId);
    }

    @Override
    @Transactional
    public AdminContractorProfile suspend(final long accountId) {
        final var verifierId = currentUserProvider.require().id();
        final var existing = requireProfile(accountId);
        if (!existing.canBeSuspended()) {
            throw new InvalidVerificationTransitionException(
                    accountId, existing.verificationStatus(), ContractorVerificationStatus.SUSPENDED
            );
        }
        if (!repository.suspend(accountId, verifierId, clock.instant())) {
            throw new InvalidVerificationTransitionException(
                    accountId, existing.verificationStatus(), ContractorVerificationStatus.SUSPENDED
            );
        }
        return requireAdminProfile(accountId);
    }

    @Override
    @Transactional(readOnly = true)
    public boolean isApproved(final long accountId) {
        return repository.isApproved(accountId);
    }

    private ContractorProfile requireProfile(final long accountId) {
        return repository.findByAccountId(accountId)
                .orElseThrow(() -> new ContractorProfileNotFoundException(accountId));
    }

    private AdminContractorProfile requireAdminProfile(final long accountId) {
        return repository.findAdminByAccountId(accountId)
                .orElseThrow(() -> new ContractorProfileNotFoundException(accountId));
    }

    private static @Nullable String normalizeOptional(final @Nullable String value) {
        if (value == null) {
            return null;
        }
        final var trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
