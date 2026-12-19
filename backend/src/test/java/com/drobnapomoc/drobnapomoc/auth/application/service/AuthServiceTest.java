package com.drobnapomoc.drobnapomoc.auth.application.service;

import com.drobnapomoc.drobnapomoc.auth.application.command.RegisterUserCommand;
import com.drobnapomoc.drobnapomoc.auth.application.dto.AccountSummaryDto;
import com.drobnapomoc.drobnapomoc.auth.application.port.out.AccountRepository;
import com.drobnapomoc.drobnapomoc.auth.application.port.out.AuthConsentPort;
import com.drobnapomoc.drobnapomoc.auth.application.port.out.PasswordEncoderPort;
import com.drobnapomoc.drobnapomoc.auth.domain.Account;
import com.drobnapomoc.drobnapomoc.shared.domain.AccountRole;
import com.drobnapomoc.drobnapomoc.shared.domain.exception.UnauthenticatedException;
import com.drobnapomoc.drobnapomoc.auth.domain.AccountStatus;
import com.drobnapomoc.drobnapomoc.auth.domain.exception.AuthValidationException;
import com.drobnapomoc.drobnapomoc.auth.domain.exception.EmailAlreadyTakenException;
import com.drobnapomoc.drobnapomoc.shared.domain.exception.FieldViolation;
import org.assertj.core.api.SoftAssertions;
import org.assertj.core.api.junit.jupiter.SoftAssertionsExtension;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.BDDMockito.given;
import static org.mockito.BDDMockito.then;
import static org.mockito.Mockito.never;

@ExtendWith({MockitoExtension.class, SoftAssertionsExtension.class})
class AuthServiceTest {

    private static final Instant CREATED_AT = Instant.parse("2026-10-20T12:00:00Z");
    private static final String ANNA_EMAIL = "anna.kowalska@example.com";
    private static final String SUSPENDED_EMAIL = "zawieszony@example.com";
    private static final String VALID_PHRASE = "Haslo123!";
    private static final String ENCODED_HASH = "hashed-value-123";
    private static final String FIRST_NAME = "Anna";
    private static final String LAST_NAME = "Kowalska";
    private static final String PHONE = "+48123456789";

    @Mock
    private AccountRepository accountRepository;

    @Mock
    private PasswordEncoderPort passwordEncoder;


    @Mock
    private AuthConsentPort consentPort;

    @InjectMocks
    private AuthService authService;

    private static Account activeAccount() {
        return new Account(
                1L,
                ANNA_EMAIL,
                ENCODED_HASH,
                FIRST_NAME,
                LAST_NAME,
                PHONE,
                AccountStatus.ACTIVE,
                Set.of(AccountRole.CLIENT),
                CREATED_AT,
                null
        );
    }

    private static Account suspendedAccount() {
        return new Account(
                2L,
                SUSPENDED_EMAIL,
                ENCODED_HASH,
                "Jan",
                "Zawieszony",
                PHONE,
                AccountStatus.SUSPENDED,
                Set.of(AccountRole.CLIENT),
                CREATED_AT,
                null
        );
    }

    @Nested
    class RegisterTests {

        @Test
        void shouldRegisterNewUserSuccessfully(final SoftAssertions softly) {
            // given
            final var command = new RegisterUserCommand(
                    "  Anna.Kowalska@EXAMPLE.com  ",
                    VALID_PHRASE,
                    "  " + FIRST_NAME + " ",
                    " " + LAST_NAME + " ",
                    " " + PHONE + " ",
                    true
            );
            final var savedAccount = activeAccount();
            final var accountCaptor = ArgumentCaptor.forClass(Account.class);

            given(accountRepository.existsByEmail(ANNA_EMAIL)).willReturn(false);
            given(passwordEncoder.encode(VALID_PHRASE)).willReturn(ENCODED_HASH);
            given(accountRepository.insert(accountCaptor.capture())).willReturn(1L);
            given(accountRepository.findById(1L)).willReturn(Optional.of(savedAccount));

            // when
            final var result = authService.register(command);

            // then
            final var inserted = accountCaptor.getValue();
            softly.assertThat(inserted.id()).isNull();
            softly.assertThat(inserted.email()).isEqualTo(ANNA_EMAIL);
            softly.assertThat(inserted.passwordHash()).isEqualTo(ENCODED_HASH);
            softly.assertThat(inserted.firstName()).isEqualTo(FIRST_NAME);
            softly.assertThat(inserted.lastName()).isEqualTo(LAST_NAME);
            softly.assertThat(inserted.phone()).isEqualTo(PHONE);
            softly.assertThat(inserted.roles()).containsExactlyInAnyOrder(AccountRole.CLIENT, AccountRole.CAREGIVER);

            softly.assertThat(result.id()).isEqualTo(1L);
            softly.assertThat(result.email()).isEqualTo(ANNA_EMAIL);
            softly.assertThat(result.firstName()).isEqualTo(FIRST_NAME);
            softly.assertThat(result.lastName()).isEqualTo(LAST_NAME);
            softly.assertThat(result.phone()).isEqualTo(PHONE);
            softly.assertThat(result.roles()).containsExactly(AccountRole.CLIENT);

            then(consentPort).should().recordAccountRegistration(1L);
        }

        @Test
        void shouldThrowValidationExceptionWhenDataProcessingConsentIsFalse() {
            // given
            final var command = new RegisterUserCommand(
                    ANNA_EMAIL,
                    VALID_PHRASE,
                    FIRST_NAME,
                    LAST_NAME,
                    PHONE,
                    false
            );

            // when & then
            assertThatThrownBy(() -> authService.register(command))
                    .isInstanceOf(AuthValidationException.class)
                    .extracting(ex -> ((AuthValidationException) ex).violations())
                    .isEqualTo(List.of(new FieldViolation("dataProcessingConsent", AuthService.CONSENT_REQUIRED)));

            then(accountRepository).shouldHaveNoInteractions();
            then(passwordEncoder).shouldHaveNoInteractions();
            then(consentPort).shouldHaveNoInteractions();
        }

        @Test
        void shouldThrowEmailTakenExceptionWhenEmailAlreadyExists() {
            // given
            final var command = new RegisterUserCommand(
                    "  ANNA.Kowalska@example.com ",
                    VALID_PHRASE,
                    FIRST_NAME,
                    LAST_NAME,
                    PHONE,
                    true
            );
            given(accountRepository.existsByEmail(ANNA_EMAIL)).willReturn(true);

            // when & then
            assertThatThrownBy(() -> authService.register(command))
                    .isInstanceOf(EmailAlreadyTakenException.class);

            then(passwordEncoder).shouldHaveNoInteractions();
            then(accountRepository).should(never()).insert(any());
            then(consentPort).shouldHaveNoInteractions();
        }

        @Test
        void shouldThrowIllegalStateWhenInsertedAccountCannotBeReloaded() {
            // given
            final var command = new RegisterUserCommand(
                    ANNA_EMAIL,
                    VALID_PHRASE,
                    FIRST_NAME,
                    LAST_NAME,
                    PHONE,
                    true
            );
            given(accountRepository.existsByEmail(ANNA_EMAIL)).willReturn(false);
            given(passwordEncoder.encode(VALID_PHRASE)).willReturn(ENCODED_HASH);
            given(accountRepository.insert(any(Account.class))).willReturn(99L);
            given(accountRepository.findById(99L)).willReturn(Optional.empty());

            // when & then
            assertThatThrownBy(() -> authService.register(command))
                    .isInstanceOf(IllegalStateException.class)
                    .hasMessageContaining("99");

            then(consentPort).should().recordAccountRegistration(99L);
        }
    }

    @Nested
    class SessionTests {

        @Test
        void shouldGetCurrentUserSuccessfully(final SoftAssertions softly) {
            // given
            final var account = activeAccount();
            given(accountRepository.findById(1L)).willReturn(Optional.of(account));

            // when
            final var result = authService.getCurrentUser(1L);

            // then
            softly.assertThat(result.id()).isEqualTo(1L);
            softly.assertThat(result.email()).isEqualTo(ANNA_EMAIL);
            softly.assertThat(result.firstName()).isEqualTo(FIRST_NAME);
            softly.assertThat(result.lastName()).isEqualTo(LAST_NAME);
            softly.assertThat(result.phone()).isEqualTo(PHONE);
            softly.assertThat(result.roles()).containsExactly(AccountRole.CLIENT);
        }

        @Test
        void shouldThrowUnauthenticatedExceptionWhenAccountNotFoundInRepository() {
            // given
            given(accountRepository.findById(404L)).willReturn(Optional.empty());

            // when & then
            assertThatThrownBy(() -> authService.getCurrentUser(404L))
                    .isInstanceOf(UnauthenticatedException.class);
        }

        @Test
        void testGrantRole_givenAccountIdAndRole_shouldDelegateToRepository() {
            // when
            authService.grantRole(1L, AccountRole.CONTRACTOR);

            // then
            then(accountRepository).should().grantRole(1L, AccountRole.CONTRACTOR);
        }

        @Test
        void testFindById_givenExistingAccount_shouldReturnSummaryWithNormalizedPhone(final SoftAssertions softly) {
            // given
            final var accountWithLocalPhone = new Account(
                    1L, ANNA_EMAIL, ENCODED_HASH, FIRST_NAME, LAST_NAME, "123456789",
                    AccountStatus.ACTIVE, Set.of(AccountRole.CLIENT, AccountRole.CAREGIVER), CREATED_AT, null);
            given(accountRepository.findById(1L)).willReturn(Optional.of(accountWithLocalPhone));
            given(accountRepository.findById(99L)).willReturn(Optional.empty());

            // when & then
            softly.assertThat(authService.findById(1L))
                    .contains(new AccountSummaryDto(1L, FIRST_NAME, LAST_NAME, "+48123456789"));
            softly.assertThat(authService.findById(99L)).isEmpty();
        }

        @Test
        void testFindSingleActiveAccountIdByPhone_givenZeroOneOrTwoMatches_shouldReturnOnlySingleMatch(
                final SoftAssertions softly
        ) {
            // given
            given(accountRepository.findActiveIdsByPhone("+48111111111")).willReturn(List.of());
            given(accountRepository.findActiveIdsByPhone("+48222222222")).willReturn(List.of(7L));
            given(accountRepository.findActiveIdsByPhone("+48333333333")).willReturn(List.of(7L, 8L));

            // when & then
            softly.assertThat(authService.findSingleActiveAccountIdByPhone("+48111111111")).isEmpty();
            softly.assertThat(authService.findSingleActiveAccountIdByPhone("+48222222222")).contains(7L);
            softly.assertThat(authService.findSingleActiveAccountIdByPhone("+48333333333")).isEmpty();
            assertThat(authService.findSingleActiveAccountIdByPhone("222222222")).contains(7L);
        }
    }

    @Nested
    class FindByEmailTests {

        @Test
        void testFindByEmail_givenMixedCaseEmail_shouldLookUpTrimmedLowerCase() {
            // given
            given(accountRepository.findByEmail(ANNA_EMAIL)).willReturn(Optional.of(activeAccount()));

            // when
            final var result = authService.findByEmail("  Anna.Kowalska@EXAMPLE.com ");

            // then
            assertThat(result).contains(activeAccount());
        }
    }
}
