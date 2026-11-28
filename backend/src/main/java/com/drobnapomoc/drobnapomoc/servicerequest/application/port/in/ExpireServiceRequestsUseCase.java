package com.drobnapomoc.drobnapomoc.servicerequest.application.port.in;

public interface ExpireServiceRequestsUseCase {

    /** @return how many requests were moved to {@code EXPIRED} */
    int expireOverdue();
}
