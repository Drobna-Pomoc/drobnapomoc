package com.drobnapomoc.drobnapomoc.servicerequest.adapter.in.scheduling;

import com.drobnapomoc.drobnapomoc.servicerequest.application.port.in.ExpireServiceRequestsUseCase;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import static org.mockito.BDDMockito.given;
import static org.mockito.BDDMockito.then;

@ExtendWith(MockitoExtension.class)
class ServiceRequestExpiryJobTest {

    @Mock
    private ExpireServiceRequestsUseCase expireServiceRequests;

    @InjectMocks
    private ServiceRequestExpiryJob job;

    @Test
    void testExpireOverdue_givenScheduledRun_shouldExpireOverdueRequests() {
        // given
        given(expireServiceRequests.expireOverdue()).willReturn(3);

        // when
        job.expireOverdue();

        // then
        then(expireServiceRequests).should().expireOverdue();
    }
}
