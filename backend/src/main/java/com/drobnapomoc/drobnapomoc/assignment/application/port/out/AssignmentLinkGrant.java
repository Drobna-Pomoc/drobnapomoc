package com.drobnapomoc.drobnapomoc.assignment.application.port.out;

import org.jspecify.annotations.Nullable;

/**
 * A verified link: the token to use up, its service request and, for confirmation links, the assignment it was
 * sent for (tracking links carry none).
 */
public record AssignmentLinkGrant(long tokenId, long serviceRequestId, @Nullable Long assignmentId) {
}
