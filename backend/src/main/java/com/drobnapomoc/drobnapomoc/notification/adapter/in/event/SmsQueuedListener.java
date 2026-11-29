package com.drobnapomoc.drobnapomoc.notification.adapter.in.event;

import com.drobnapomoc.drobnapomoc.notification.application.port.in.DispatchSmsUseCase;
import com.drobnapomoc.drobnapomoc.notification.domain.event.SmsQueuedEvent;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

/**
 * Sends only after the business change committed. {@code fallbackExecution} covers publishers without a
 * transaction (creating a service request is not transactional because of the price estimate call).
 */
@Component
@RequiredArgsConstructor
class SmsQueuedListener {

    private final DispatchSmsUseCase dispatchSms;

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT, fallbackExecution = true)
    void onSmsQueued(final SmsQueuedEvent event) {
        dispatchSms.dispatch(event.smsMessageId());
    }
}
