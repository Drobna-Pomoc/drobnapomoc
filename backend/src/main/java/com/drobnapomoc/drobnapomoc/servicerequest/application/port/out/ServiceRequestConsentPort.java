package com.drobnapomoc.drobnapomoc.servicerequest.application.port.out;

import org.jspecify.annotations.Nullable;

import java.time.Instant;

public interface ServiceRequestConsentPort {

    long recordDataProcessing(@Nullable Long accountId, long clientId, Instant givenAt);
}
