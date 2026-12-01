package com.drobnapomoc.drobnapomoc.notification.application.service;

import com.drobnapomoc.drobnapomoc.notification.application.port.out.SmsMessageRepository;
import com.drobnapomoc.drobnapomoc.notification.application.port.out.SmsSendResult;
import com.drobnapomoc.drobnapomoc.notification.application.port.out.SmsSender;
import com.drobnapomoc.drobnapomoc.notification.domain.QueuedSms;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThatCode;
import static org.mockito.BDDMockito.given;
import static org.mockito.BDDMockito.then;

@ExtendWith(MockitoExtension.class)
class SmsDispatchServiceTest {

    private static final Instant NOW = Instant.parse("2026-12-01T12:00:00Z");
    private static final long SMS_ID = 9L;
    private static final QueuedSms QUEUED = new QueuedSms(SMS_ID, "+48600123456", "DrobnaPomoc: test");

    @Mock
    private SmsMessageRepository repository;

    @Mock
    private SmsSender sender;

    private SmsDispatchService service;

    @BeforeEach
    void setUp() {
        service = new SmsDispatchService(repository, sender, Clock.fixed(NOW, ZoneOffset.UTC));
    }

    @Test
    void testDispatch_givenSenderAccepts_shouldMarkSent() {
        // given
        given(repository.findQueued(SMS_ID)).willReturn(Optional.of(QUEUED));
        given(sender.send(QUEUED.phone(), QUEUED.body())).willReturn(new SmsSendResult("log-1"));

        // when
        service.dispatch(SMS_ID);

        // then
        then(repository).should().markSent(SMS_ID, "log-1", NOW);
    }

    @Test
    void testDispatch_givenSenderFails_shouldMarkFailedWithoutThrowing() {
        // given
        given(repository.findQueued(SMS_ID)).willReturn(Optional.of(QUEUED));
        given(sender.send(QUEUED.phone(), QUEUED.body())).willThrow(new IllegalStateException("Gateway down"));

        // when & then
        assertThatCode(() -> service.dispatch(SMS_ID)).doesNotThrowAnyException();
        then(repository).should().markFailed(SMS_ID, "Gateway down");
    }

    @Test
    void testDispatch_givenNoQueuedMessage_shouldNotSend() {
        // given
        given(repository.findQueued(SMS_ID)).willReturn(Optional.empty());

        // when
        service.dispatch(SMS_ID);

        // then
        then(sender).shouldHaveNoInteractions();
    }
}
