package com.drobnapomoc.drobnapomoc.servicerequest.adapter.in.scheduling;

import com.drobnapomoc.drobnapomoc.servicerequest.application.port.in.ExpireServiceRequestsUseCase;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Slf4j
@Component
@RequiredArgsConstructor
class ServiceRequestExpiryJob {

    private final ExpireServiceRequestsUseCase expireServiceRequests;

    @Scheduled(cron = "${drobnapomoc.service-request.expiry-cron}", zone = "Europe/Warsaw")
    void expireOverdue() {
        final var expired = expireServiceRequests.expireOverdue();
        log.info("Expired {} overdue service requests", expired);
    }
}
