package com.drobnapomoc.drobnapomoc.accesslink.application.port.in;

import com.drobnapomoc.drobnapomoc.accesslink.domain.TokenPurpose;
import org.jspecify.annotations.Nullable;

import java.time.Instant;

public interface IssueAccessLinkUseCase {

    /** Stores a new link and returns its raw token; only the hash is kept, so the token cannot be read again. */
    String issue(TokenPurpose purpose, long serviceRequestId, @Nullable Long assignmentId, Instant expiresAt);
}
