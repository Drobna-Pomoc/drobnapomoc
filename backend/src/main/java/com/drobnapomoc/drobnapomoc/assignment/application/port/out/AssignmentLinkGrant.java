package com.drobnapomoc.drobnapomoc.assignment.application.port.out;

import org.jspecify.annotations.Nullable;

public record AssignmentLinkGrant(long tokenId, long serviceRequestId, @Nullable Long assignmentId) {
}
