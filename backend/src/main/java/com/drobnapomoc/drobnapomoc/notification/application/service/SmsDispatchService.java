package com.drobnapomoc.drobnapomoc.notification.application.service;

import com.drobnapomoc.drobnapomoc.notification.application.port.in.DispatchSmsUseCase;
import com.drobnapomoc.drobnapomoc.notification.application.port.out.SmsMessageRepository;
import com.drobnapomoc.drobnapomoc.notification.application.port.out.SmsSender;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.util.Objects;

@Service
@RequiredArgsConstructor
class SmsDispatchService implements DispatchSmsUseCase {

    private static final int MAX_ERROR_LENGTH = 1000;

    private final SmsMessageRepository repository;
    private final SmsSender sender;
    private final Clock clock;

    /** Runs after the business transaction committed, so it needs a transaction of its own. */
    @Override
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void dispatch(final long smsMessageId) {
        repository.findQueued(smsMessageId).ifPresent(queued -> {
            try {
                final var result = sender.send(queued.phone(), queued.body());
                repository.markSent(queued.id(), result.providerMessageId(), clock.instant());
            } catch (final RuntimeException ex) {
                repository.markFailed(queued.id(), errorMessage(ex));
            }
        });
    }

    private static String errorMessage(final RuntimeException ex) {
        final var message = Objects.requireNonNullElse(ex.getMessage(), ex.getClass().getSimpleName());
        return message.length() > MAX_ERROR_LENGTH ? message.substring(0, MAX_ERROR_LENGTH) : message;
    }
}
