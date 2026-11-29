package com.drobnapomoc.drobnapomoc.accesslink.application.port.in;

public interface UseAccessLinkUseCase {

    /**
     * Marks a link as used, within the caller's transaction.
     *
     * @throws com.drobnapomoc.drobnapomoc.shared.domain.exception.AccessLinkExpiredException the link is no longer
     *         usable
     */
    void markUsed(long tokenId);
}
