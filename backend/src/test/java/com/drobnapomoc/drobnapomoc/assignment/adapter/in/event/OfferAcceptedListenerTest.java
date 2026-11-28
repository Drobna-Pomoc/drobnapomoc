package com.drobnapomoc.drobnapomoc.assignment.adapter.in.event;

import com.drobnapomoc.drobnapomoc.assignment.application.command.CreateAssignmentCommand;
import com.drobnapomoc.drobnapomoc.assignment.application.port.in.CreateAssignmentUseCase;
import com.drobnapomoc.drobnapomoc.offer.domain.event.OfferAcceptedEvent;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Instant;

import static org.mockito.BDDMockito.then;

@ExtendWith(MockitoExtension.class)
class OfferAcceptedListenerTest {

    @Mock
    private CreateAssignmentUseCase createAssignment;

    @InjectMocks
    private OfferAcceptedListener listener;

    @Test
    void testOnOfferAccepted_givenEvent_shouldCreateAssignmentFromOfferData() {
        // given
        final var proposedStart = Instant.parse("2026-12-02T09:00:00Z");
        final var acceptedAt = Instant.parse("2026-11-28T12:00:00Z");

        // when
        listener.onOfferAccepted(new OfferAcceptedEvent(512L, 1024L, 42L, 15000L, proposedStart, acceptedAt));

        // then
        then(createAssignment).should()
                .create(new CreateAssignmentCommand(512L, 1024L, 42L, 15000L, proposedStart, acceptedAt));
    }
}
