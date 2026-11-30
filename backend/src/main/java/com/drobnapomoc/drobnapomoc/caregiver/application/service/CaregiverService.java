package com.drobnapomoc.drobnapomoc.caregiver.application.service;

import com.drobnapomoc.drobnapomoc.caregiver.application.command.ConfirmCaregiverLinkCommand;
import com.drobnapomoc.drobnapomoc.caregiver.application.command.RequestCaregiverLinkCommand;
import com.drobnapomoc.drobnapomoc.caregiver.application.command.UpdateCaregiverClientCommand;
import com.drobnapomoc.drobnapomoc.caregiver.application.port.in.AcceptCaregiverLinkThroughLinkUseCase;
import com.drobnapomoc.drobnapomoc.caregiver.application.port.in.AcceptCaregiverLinkUseCase;
import com.drobnapomoc.drobnapomoc.caregiver.application.port.in.CaregiverClientAccessUseCase;
import com.drobnapomoc.drobnapomoc.caregiver.application.port.in.ConfirmCaregiverLinkUseCase;
import com.drobnapomoc.drobnapomoc.caregiver.application.port.in.DeclineCaregiverLinkUseCase;
import com.drobnapomoc.drobnapomoc.caregiver.application.port.in.GetLinkCaregiverInvitationUseCase;
import com.drobnapomoc.drobnapomoc.caregiver.application.port.in.GetMyClientUseCase;
import com.drobnapomoc.drobnapomoc.caregiver.application.port.in.ListMyCaregiversUseCase;
import com.drobnapomoc.drobnapomoc.caregiver.application.port.in.ListMyClientsUseCase;
import com.drobnapomoc.drobnapomoc.caregiver.application.port.in.RejectCaregiverLinkThroughLinkUseCase;
import com.drobnapomoc.drobnapomoc.caregiver.application.port.in.RejectCaregiverLinkUseCase;
import com.drobnapomoc.drobnapomoc.caregiver.application.port.in.RequestCaregiverLinkUseCase;
import com.drobnapomoc.drobnapomoc.caregiver.application.port.in.RevokeMyCaregiverUseCase;
import com.drobnapomoc.drobnapomoc.caregiver.application.port.in.RevokeMyClientLinkUseCase;
import com.drobnapomoc.drobnapomoc.caregiver.application.port.in.UpdateMyClientUseCase;
import com.drobnapomoc.drobnapomoc.caregiver.application.port.out.CaregiverAccessLinkPort;
import com.drobnapomoc.drobnapomoc.caregiver.application.port.out.CaregiverAccountPort;
import com.drobnapomoc.drobnapomoc.caregiver.application.port.out.CaregiverDictionaryPort;
import com.drobnapomoc.drobnapomoc.caregiver.application.port.out.CaregiverLinkRepository;
import com.drobnapomoc.drobnapomoc.caregiver.domain.CaregiverClientLink;
import com.drobnapomoc.drobnapomoc.caregiver.domain.CaregiverLinkStatus;
import com.drobnapomoc.drobnapomoc.caregiver.domain.CaregiverSummary;
import com.drobnapomoc.drobnapomoc.caregiver.domain.ClientCaregiverLink;
import com.drobnapomoc.drobnapomoc.caregiver.domain.ConsentSource;
import com.drobnapomoc.drobnapomoc.caregiver.domain.NewCaregiverClient;
import com.drobnapomoc.drobnapomoc.caregiver.domain.event.CaregiverLinkRequestedEvent;
import com.drobnapomoc.drobnapomoc.caregiver.domain.exception.CaregiverLinkAlreadyExistsException;
import com.drobnapomoc.drobnapomoc.caregiver.domain.exception.CaregiverLinkNotFoundException;
import com.drobnapomoc.drobnapomoc.caregiver.domain.exception.CaregiverLinkStateConflictException;
import com.drobnapomoc.drobnapomoc.caregiver.domain.exception.CaregiverValidationException;
import com.drobnapomoc.drobnapomoc.shared.domain.CurrentUserProvider;
import com.drobnapomoc.drobnapomoc.shared.domain.PhoneNumber;
import com.drobnapomoc.drobnapomoc.shared.domain.exception.FieldViolation;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
class CaregiverService implements
        RequestCaregiverLinkUseCase,
        ListMyClientsUseCase,
        GetMyClientUseCase,
        UpdateMyClientUseCase,
        RevokeMyClientLinkUseCase,
        ListMyCaregiversUseCase,
        AcceptCaregiverLinkUseCase,
        RejectCaregiverLinkUseCase,
        RevokeMyCaregiverUseCase,
        ConfirmCaregiverLinkUseCase,
        DeclineCaregiverLinkUseCase,
        CaregiverClientAccessUseCase,
        GetLinkCaregiverInvitationUseCase,
        AcceptCaregiverLinkThroughLinkUseCase,
        RejectCaregiverLinkThroughLinkUseCase {

    static final String EMPTY_FIELD = "Pole nie może być puste.";
    static final String DISTRICT_INVALID = "Wybrana dzielnica nie istnieje.";
    static final String SELF_LINK_NOT_ALLOWED = "Nie można powiązać własnego numeru telefonu jako podopiecznego.";
    static final String POLICY_VERSION = "1.0";

    private final CaregiverLinkRepository repository;
    private final CaregiverDictionaryPort dictionaryPort;
    private final CaregiverAccountPort accountPort;
    private final CaregiverAccessLinkPort accessLinkPort;
    private final CurrentUserProvider currentUserProvider;
    private final ApplicationEventPublisher eventPublisher;
    private final Clock clock;

    @Override
    @Transactional
    public CaregiverClientLink requestLink(final RequestCaregiverLinkCommand command) {
        final var caregiver = requireCurrentAccount();
        final var normalizedPhone = PhoneNumber.normalize(command.phone());

        final var violations = new ArrayList<FieldViolation>();
        validateCommonFields(
                command.firstName(), command.lastName(), command.street(), command.houseNumber(),
                command.districtId(), violations
        );
        if (normalizedPhone.equals(caregiver.phone())) {
            violations.add(new FieldViolation("phone", SELF_LINK_NOT_ALLOWED));
        }
        if (!violations.isEmpty()) {
            throw new CaregiverValidationException(violations);
        }

        if (repository.hasLiveLinkByCaregiverAndPhone(caregiver.id(), normalizedPhone)) {
            throw new CaregiverLinkAlreadyExistsException(caregiver.id());
        }

        final var now = clock.instant();
        final var created = repository.createPending(
                caregiver.id(),
                new NewCaregiverClient(
                        command.firstName().trim(),
                        command.lastName().trim(),
                        normalizedPhone,
                        command.street().trim(),
                        command.houseNumber().trim(),
                        normalizeOptional(command.apartmentNumber()),
                        command.postalCode().trim(),
                        command.districtId()
                ),
                now
        );

        eventPublisher.publishEvent(new CaregiverLinkRequestedEvent(
                created.id(),
                created.clientId(),
                caregiver.id(),
                normalizedPhone,
                caregiver.firstName() + " " + caregiver.lastName(),
                now
        ));
        return created;
    }

    @Override
    @Transactional(readOnly = true)
    public List<CaregiverClientLink> listMyClients(final @Nullable CaregiverLinkStatus status) {
        return repository.findByCaregiver(currentUserProvider.require().id(), status);
    }

    @Override
    @Transactional(readOnly = true)
    public CaregiverClientLink getMyClient(final long linkId) {
        return requireCaregiverLink(linkId, currentUserProvider.require().id());
    }

    @Override
    @Transactional
    public CaregiverClientLink updateMyClient(final UpdateCaregiverClientCommand command) {
        final var violations = new ArrayList<FieldViolation>();
        validateCommonFields(
                command.firstName(), command.lastName(), command.street(), command.houseNumber(),
                command.districtId(), violations
        );
        if (!violations.isEmpty()) {
            throw new CaregiverValidationException(violations);
        }

        final var caregiverId = currentUserProvider.require().id();
        final var link = requireCaregiverLink(command.linkId(), caregiverId);
        if (!link.canUpdateClient()) {
            throw new CaregiverLinkStateConflictException(CaregiverLinkStateConflictException.UPDATE_REQUIRES_ACTIVE);
        }

        final var updated = repository.updateActiveClient(
                link.id(),
                caregiverId,
                command.firstName().trim(),
                command.lastName().trim(),
                command.street().trim(),
                command.houseNumber().trim(),
                normalizeOptional(command.apartmentNumber()),
                command.postalCode().trim(),
                command.districtId()
        );
        requireApplied(updated, CaregiverLinkStateConflictException.UPDATE_REQUIRES_ACTIVE);
        return reloadCaregiverView(link.id());
    }

    @Override
    @Transactional
    public CaregiverClientLink revokeMyClientLink(final long linkId) {
        final var caregiverId = currentUserProvider.require().id();
        final var link = requireCaregiverLink(linkId, caregiverId);
        if (!link.canRevoke()) {
            throw new CaregiverLinkStateConflictException(CaregiverLinkStateConflictException.REVOKE_NOT_ALLOWED);
        }
        final var now = clock.instant();
        requireApplied(
                repository.revokeByCaregiver(link.id(), caregiverId, now),
                CaregiverLinkStateConflictException.REVOKE_NOT_ALLOWED
        );
        accessLinkPort.revokeForCaregiverLink(link.id(), now);
        return reloadCaregiverView(link.id());
    }

    @Override
    @Transactional(readOnly = true)
    public List<ClientCaregiverLink> listMyCaregivers(final @Nullable CaregiverLinkStatus status) {
        final var account = requireCurrentAccount();
        return repository.findForClientAccount(account.id(), account.phone(), status);
    }

    @Override
    @Transactional
    public ClientCaregiverLink acceptCaregiverLink(final long linkId) {
        final var account = requireCurrentAccount();
        final var link = repository.findClientViewByIdForAccount(linkId, account.id(), account.phone())
                .orElseThrow(() -> new CaregiverLinkNotFoundException(linkId));
        if (!link.canAcceptOrReject()) {
            throw new CaregiverLinkStateConflictException(CaregiverLinkStateConflictException.DECISION_REQUIRES_PENDING);
        }
        final var now = clock.instant();
        requireApplied(
                repository.activateWithConsent(
                        link.id(), account.id(), ConsentSource.WEB_FORM, null, POLICY_VERSION, now),
                CaregiverLinkStateConflictException.DECISION_REQUIRES_PENDING
        );
        accessLinkPort.revokeForCaregiverLink(link.id(), now);
        return reloadClientView(link.id());
    }

    @Override
    @Transactional
    public ClientCaregiverLink rejectCaregiverLink(final long linkId) {
        final var account = requireCurrentAccount();
        final var link = repository.findClientViewByIdForAccount(linkId, account.id(), account.phone())
                .orElseThrow(() -> new CaregiverLinkNotFoundException(linkId));
        if (!link.canAcceptOrReject()) {
            throw new CaregiverLinkStateConflictException(CaregiverLinkStateConflictException.DECISION_REQUIRES_PENDING);
        }
        final var now = clock.instant();
        requireApplied(
                repository.rejectPending(link.id(), now),
                CaregiverLinkStateConflictException.DECISION_REQUIRES_PENDING
        );
        accessLinkPort.revokeForCaregiverLink(link.id(), now);
        return reloadClientView(link.id());
    }

    @Override
    @Transactional
    public ClientCaregiverLink revokeMyCaregiver(final long linkId) {
        final var account = requireCurrentAccount();
        final var link = repository.findClientViewByIdForAccount(linkId, account.id(), account.phone())
                .orElseThrow(() -> new CaregiverLinkNotFoundException(linkId));
        if (!link.canRevoke()) {
            throw new CaregiverLinkStateConflictException(
                    CaregiverLinkStateConflictException.CLIENT_REVOKE_REQUIRES_ACTIVE);
        }
        requireApplied(
                repository.revokeActiveByClientAccount(link.id(), account.id(), clock.instant()),
                CaregiverLinkStateConflictException.CLIENT_REVOKE_REQUIRES_ACTIVE
        );
        return reloadClientView(link.id());
    }

    @Override
    @Transactional
    public CaregiverClientLink confirm(final ConfirmCaregiverLinkCommand command) {
        final var link = repository.findById(command.linkId())
                .orElseThrow(() -> new CaregiverLinkNotFoundException(command.linkId()));
        if (!link.isPending()) {
            throw new CaregiverLinkStateConflictException(CaregiverLinkStateConflictException.DECISION_REQUIRES_PENDING);
        }
        final var now = clock.instant();
        final var matchedAccountId = accountPort.findSingleActiveAccountIdByPhone(link.client().phone()).orElse(null);
        requireApplied(
                repository.activateWithConsent(
                        link.id(), matchedAccountId, command.source(), command.recordedBy(),
                        POLICY_VERSION, now),
                CaregiverLinkStateConflictException.DECISION_REQUIRES_PENDING
        );
        accessLinkPort.revokeForCaregiverLink(link.id(), now);
        return reloadCaregiverView(link.id());
    }

    @Override
    @Transactional
    public CaregiverClientLink decline(final long linkId) {
        final var link = repository.findById(linkId)
                .orElseThrow(() -> new CaregiverLinkNotFoundException(linkId));
        if (!link.isPending()) {
            throw new CaregiverLinkStateConflictException(CaregiverLinkStateConflictException.DECISION_REQUIRES_PENDING);
        }
        final var now = clock.instant();
        requireApplied(
                repository.rejectPending(link.id(), now),
                CaregiverLinkStateConflictException.DECISION_REQUIRES_PENDING
        );
        accessLinkPort.revokeForCaregiverLink(link.id(), now);
        return reloadCaregiverView(link.id());
    }

    @Override
    @Transactional(readOnly = true)
    public ClientCaregiverLink getForLink(final String token) {
        final var grant = accessLinkPort.verifyConfirmCaregiver(token);
        return repository.findClientViewById(grant.caregiverLinkId())
                .orElseThrow(() -> new CaregiverLinkNotFoundException(grant.caregiverLinkId()));
    }

    @Override
    @Transactional
    public ClientCaregiverLink acceptThroughLink(final String token) {
        final var grant = accessLinkPort.verifyConfirmCaregiver(token);
        final var link = repository.findById(grant.caregiverLinkId())
                .orElseThrow(() -> new CaregiverLinkNotFoundException(grant.caregiverLinkId()));
        if (!link.isPending()) {
            throw new CaregiverLinkStateConflictException(CaregiverLinkStateConflictException.DECISION_REQUIRES_PENDING);
        }
        final var now = clock.instant();
        final var matchedAccountId = accountPort.findSingleActiveAccountIdByPhone(link.client().phone()).orElse(null);
        requireApplied(
                repository.activateWithConsent(
                        link.id(), matchedAccountId, ConsentSource.WEB_FORM, null, POLICY_VERSION, now),
                CaregiverLinkStateConflictException.DECISION_REQUIRES_PENDING
        );
        accessLinkPort.markUsed(grant.tokenId());
        accessLinkPort.revokeForCaregiverLink(link.id(), now);
        return reloadClientView(link.id());
    }

    @Override
    @Transactional
    public ClientCaregiverLink rejectThroughLink(final String token) {
        final var grant = accessLinkPort.verifyConfirmCaregiver(token);
        final var link = repository.findById(grant.caregiverLinkId())
                .orElseThrow(() -> new CaregiverLinkNotFoundException(grant.caregiverLinkId()));
        if (!link.isPending()) {
            throw new CaregiverLinkStateConflictException(CaregiverLinkStateConflictException.DECISION_REQUIRES_PENDING);
        }
        final var now = clock.instant();
        requireApplied(
                repository.rejectPending(link.id(), now),
                CaregiverLinkStateConflictException.DECISION_REQUIRES_PENDING
        );
        accessLinkPort.markUsed(grant.tokenId());
        accessLinkPort.revokeForCaregiverLink(link.id(), now);
        return reloadClientView(link.id());
    }

    @Override
    @Transactional(readOnly = true)
    public boolean canUseClientForRequest(final long accountId, final long clientId) {
        return repository.canUseClientForRequest(accountId, clientId);
    }

    private void validateCommonFields(
            final String firstName,
            final String lastName,
            final String street,
            final String houseNumber,
            final long districtId,
            final List<FieldViolation> violations
    ) {
        requireText("firstName", firstName, violations);
        requireText("lastName", lastName, violations);
        requireText("street", street, violations);
        requireText("houseNumber", houseNumber, violations);
        if (!dictionaryPort.districtExists(districtId)) {
            violations.add(new FieldViolation("districtId", DISTRICT_INVALID));
        }
    }

    private CaregiverSummary requireCurrentAccount() {
        final var accountId = currentUserProvider.require().id();
        return accountPort.findAccountById(accountId)
                .orElseThrow(() -> new IllegalStateException("Authenticated account not found: " + accountId));
    }

    private CaregiverClientLink requireCaregiverLink(final long linkId, final long caregiverId) {
        return repository.findByIdAndCaregiver(linkId, caregiverId)
                .orElseThrow(() -> new CaregiverLinkNotFoundException(linkId));
    }

    private CaregiverClientLink reloadCaregiverView(final long linkId) {
        return repository.findById(linkId)
                .orElseThrow(() -> new IllegalStateException("Stored caregiver link not found: " + linkId));
    }

    private ClientCaregiverLink reloadClientView(final long linkId) {
        return repository.findClientViewById(linkId)
                .orElseThrow(() -> new IllegalStateException("Stored caregiver link not found: " + linkId));
    }

    private static void requireApplied(final boolean applied, final String message) {
        if (!applied) {
            throw new CaregiverLinkStateConflictException(message);
        }
    }

    private static void requireText(final String field, final String value, final List<FieldViolation> violations) {
        if (value.isBlank()) {
            violations.add(new FieldViolation(field, EMPTY_FIELD));
        }
    }

    private static @Nullable String normalizeOptional(final @Nullable String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
