package com.drobnapomoc.drobnapomoc.offer.adapter.in.event;

import com.drobnapomoc.drobnapomoc.offer.application.port.in.CancelSubmittedOffersUseCase;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.event.ServiceRequestsClosedEvent;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Instant;
import java.util.List;

import static org.mockito.BDDMockito.then;

@ExtendWith(MockitoExtension.class)
class ServiceRequestsClosedListenerTest {

    @Mock
    private CancelSubmittedOffersUseCase cancelSubmittedOffers;

    @InjectMocks
    private ServiceRequestsClosedListener listener;

    @Test
    void testOnServiceRequestsClosed_givenEvent_shouldCancelSubmittedOffersOfThoseRequests() {
        // given
        final var closedAt = Instant.parse("2026-11-29T00:00:00Z");

        // when
        listener.onServiceRequestsClosed(new ServiceRequestsClosedEvent(List.of(1L, 2L), closedAt));

        // then
        then(cancelSubmittedOffers).should().cancelSubmittedForRequests(List.of(1L, 2L), closedAt);
    }
}
