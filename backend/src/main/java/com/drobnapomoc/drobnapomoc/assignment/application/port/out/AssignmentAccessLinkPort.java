package com.drobnapomoc.drobnapomoc.assignment.application.port.out;

public interface AssignmentAccessLinkPort {

    AssignmentLinkGrant verifyView(String token);

    AssignmentLinkGrant verifyWork(String token);

    AssignmentLinkGrant verifyQuality(String token);

    void markUsed(long tokenId);
}
