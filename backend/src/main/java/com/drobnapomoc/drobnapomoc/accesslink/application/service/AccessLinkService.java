package com.drobnapomoc.drobnapomoc.accesslink.application.service;

import com.drobnapomoc.drobnapomoc.accesslink.application.port.in.FindActiveAccessLinkUseCase;
import com.drobnapomoc.drobnapomoc.accesslink.application.port.in.IssueAccessLinkUseCase;
import com.drobnapomoc.drobnapomoc.accesslink.application.port.in.RevokeAccessLinksUseCase;
import com.drobnapomoc.drobnapomoc.accesslink.application.port.in.UseAccessLinkUseCase;
import com.drobnapomoc.drobnapomoc.accesslink.application.port.in.VerifyAccessLinkUseCase;
import com.drobnapomoc.drobnapomoc.accesslink.application.port.out.AccessTokenRepository;
import com.drobnapomoc.drobnapomoc.accesslink.application.port.out.TokenGenerator;
import com.drobnapomoc.drobnapomoc.accesslink.application.port.out.TokenHasher;
import com.drobnapomoc.drobnapomoc.accesslink.domain.AccessGrant;
import com.drobnapomoc.drobnapomoc.accesslink.domain.NewAccessToken;
import com.drobnapomoc.drobnapomoc.accesslink.domain.TokenPurpose;
import com.drobnapomoc.drobnapomoc.shared.domain.exception.AccessLinkExpiredException;
import com.drobnapomoc.drobnapomoc.shared.domain.exception.AccessLinkNotFoundException;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.Instant;
import java.util.EnumSet;
import java.util.List;
import java.util.Set;

@Service
@RequiredArgsConstructor
class AccessLinkService implements
        IssueAccessLinkUseCase,
        VerifyAccessLinkUseCase,
        UseAccessLinkUseCase,
        FindActiveAccessLinkUseCase,
        RevokeAccessLinksUseCase {

    private final AccessTokenRepository repository;
    private final TokenGenerator tokenGenerator;
    private final TokenHasher tokenHasher;
    private final Clock clock;

    @Override
    @Transactional
    public String issue(
            final TokenPurpose purpose,
            final long serviceRequestId,
            final @Nullable Long assignmentId,
            final Instant expiresAt
    ) {
        final var token = tokenGenerator.generate();
        repository.create(new NewAccessToken(
                tokenHasher.hash(token), purpose, serviceRequestId, assignmentId, null, expiresAt, clock.instant()));
        return token;
    }

    @Override
    @Transactional
    public String issueForCaregiverLink(final long caregiverLinkId, final Instant expiresAt) {
        final var token = tokenGenerator.generate();
        repository.create(new NewAccessToken(
                tokenHasher.hash(token), TokenPurpose.CONFIRM_CAREGIVER, null, null, caregiverLinkId,
                expiresAt, clock.instant()));
        return token;
    }

    @Override
    @Transactional(readOnly = true)
    public AccessGrant verify(final String token, final Set<TokenPurpose> allowed) {
        final var stored = repository.findByHash(tokenHasher.hash(token))
                .filter(found -> allowed.contains(found.purpose()))
                .orElseThrow(AccessLinkNotFoundException::new);
        if (!stored.isUsable(clock.instant())) {
            throw new AccessLinkExpiredException();
        }
        return stored.toGrant();
    }

    @Override
    @Transactional(readOnly = true)
    public AccessGrant resolve(final String token) {
        return verify(token, EnumSet.allOf(TokenPurpose.class));
    }

    @Override
    @Transactional
    public void markUsed(final long tokenId) {
        if (!repository.markUsed(tokenId, clock.instant())) {
            throw new AccessLinkExpiredException();
        }
    }

    @Override
    @Transactional(readOnly = true)
    public boolean hasActive(final long serviceRequestId, final TokenPurpose purpose) {
        return repository.hasActive(serviceRequestId, purpose, clock.instant());
    }

    @Override
    @Transactional
    public void revokeForRequests(final List<Long> serviceRequestIds, final Instant now) {
        repository.revokeForRequests(serviceRequestIds, now);
    }

    @Override
    @Transactional
    public void revokeForCaregiverLink(final long caregiverLinkId, final Instant now) {
        repository.revokeForCaregiverLink(caregiverLinkId, now);
    }
}
