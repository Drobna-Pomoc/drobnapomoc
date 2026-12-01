package com.drobnapomoc.drobnapomoc.notification.application.port.out;

import com.drobnapomoc.drobnapomoc.notification.domain.NewSmsMessage;
import com.drobnapomoc.drobnapomoc.notification.domain.QueuedSms;

import java.time.Instant;
import java.util.Optional;

public interface SmsMessageRepository {

    long create(NewSmsMessage message);

    Optional<QueuedSms> findQueued(long id);

    void markSent(long id, String providerMessageId, Instant sentAt);

    void markFailed(long id, String error);
}
