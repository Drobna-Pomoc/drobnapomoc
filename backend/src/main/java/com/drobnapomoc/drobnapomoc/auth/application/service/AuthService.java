package com.drobnapomoc.drobnapomoc.auth.application.service;

import com.drobnapomoc.drobnapomoc.auth.application.command.RegisterUserCommand;
import com.drobnapomoc.drobnapomoc.auth.application.dto.AccountSummaryDto;
import com.drobnapomoc.drobnapomoc.auth.application.port.in.AccountLookupUseCase;
import com.drobnapomoc.drobnapomoc.auth.application.port.in.GetCurrentUserUseCase;
import com.drobnapomoc.drobnapomoc.auth.application.port.in.GrantAccountRoleUseCase;
import com.drobnapomoc.drobnapomoc.auth.application.port.in.RegisterUserUseCase;
import com.drobnapomoc.drobnapomoc.auth.application.port.out.AccountRepository;
import com.drobnapomoc.drobnapomoc.auth.application.port.out.AuthConsentPort;
import com.drobnapomoc.drobnapomoc.auth.application.port.out.PasswordEncoderPort;
import com.drobnapomoc.drobnapomoc.auth.domain.Account;
import com.drobnapomoc.drobnapomoc.auth.domain.exception.AuthValidationException;
import com.drobnapomoc.drobnapomoc.auth.domain.exception.EmailAlreadyTakenException;
import com.drobnapomoc.drobnapomoc.shared.domain.AccountRole;
import com.drobnapomoc.drobnapomoc.shared.domain.exception.UnauthenticatedException;
import com.drobnapomoc.drobnapomoc.shared.domain.PhoneNumber;
import com.drobnapomoc.drobnapomoc.shared.domain.exception.FieldViolation;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Objects;
import java.util.Optional;

@Service
@RequiredArgsConstructor
class AuthService implements RegisterUserUseCase, GetCurrentUserUseCase, GrantAccountRoleUseCase, AccountLookupUseCase {

    static final String CONSENT_REQUIRED = "Wymagana jest zgoda na przetwarzanie danych osobowych (RODO).";

    private final AccountRepository accountRepository;
    private final PasswordEncoderPort passwordEncoder;
    private final AuthConsentPort consentPort;

    @Override
    @Transactional
    public Account register(final RegisterUserCommand command) {
        if (!command.dataProcessingConsent()) {
            throw new AuthValidationException(List.of(
                    new FieldViolation("dataProcessingConsent", CONSENT_REQUIRED)));
        }

        final var normalizedEmail = command.email().trim().toLowerCase();

        if (accountRepository.existsByEmail(normalizedEmail)) {
            throw new EmailAlreadyTakenException(normalizedEmail);
        }

        final var encodedPassword = passwordEncoder.encode(command.password());

        final var newAccount = Account.createClient(
                normalizedEmail,
                encodedPassword,
                command.firstName().trim(),
                command.lastName().trim(),
                command.phone().trim()
        );

        final var accountId = accountRepository.insert(newAccount);
        consentPort.recordAccountRegistration(accountId);

        return accountRepository.findById(accountId)
                .orElseThrow(() -> new IllegalStateException("Nie odnaleziono zapisanego konta o id " + accountId));
    }

    @Override
    @Transactional(readOnly = true)
    public Account getCurrentUser(final long accountId) {
        return accountRepository.findById(accountId)
                .orElseThrow(UnauthenticatedException::new);
    }

    @Override
    @Transactional
    public void grantRole(final long accountId, final AccountRole role) {
        accountRepository.grantRole(accountId, role);
    }

    @Override
    @Transactional(readOnly = true)
    public Optional<AccountSummaryDto> findById(final long accountId) {
        return accountRepository.findById(accountId)
                .map(account -> new AccountSummaryDto(
                        Objects.requireNonNull(account.id(), "Konto musi posiadać identyfikator ID."),
                        account.firstName(),
                        account.lastName(),
                        PhoneNumber.normalizeIfPolish(account.phone())
                ));
    }

    @Override
    @Transactional(readOnly = true)
    public Optional<Account> findByEmail(final String email) {
        return accountRepository.findByEmail(email.trim().toLowerCase());
    }

    @Override
    @Transactional(readOnly = true)
    public Optional<Long> findSingleActiveAccountIdByPhone(final String normalizedPhone) {
        final var ids = accountRepository.findActiveIdsByPhone(PhoneNumber.normalizeIfPolish(normalizedPhone));
        return ids.size() == 1 ? Optional.of(ids.getFirst()) : Optional.empty();
    }
}
