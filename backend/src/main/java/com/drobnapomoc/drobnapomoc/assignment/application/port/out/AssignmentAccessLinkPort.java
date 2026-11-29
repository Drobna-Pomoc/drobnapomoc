package com.drobnapomoc.drobnapomoc.assignment.application.port.out;

public interface AssignmentAccessLinkPort {

    /** {@code TRACK_REQUEST}, {@code CONFIRM_WORK} or {@code CONFIRM_QUALITY}. */
    AssignmentLinkGrant verifyView(String token);

    /** {@code CONFIRM_WORK} only. */
    AssignmentLinkGrant verifyWork(String token);

    /** {@code CONFIRM_QUALITY} only. */
    AssignmentLinkGrant verifyQuality(String token);

    /** Uses up the link within the caller's transaction. */
    void markUsed(long tokenId);
}
