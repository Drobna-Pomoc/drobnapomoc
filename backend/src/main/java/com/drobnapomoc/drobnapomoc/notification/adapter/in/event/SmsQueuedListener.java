package com.drobnapomoc.drobnapomoc.notification.adapter.in.event;

import com.drobnapomoc.drobnapomoc.notification.application.port.in.DispatchSmsUseCase;
import com.drobnapomoc.drobnapomoc.notification.domain.event.SmsQueuedEvent;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

@Component
@RequiredArgsConstructor
class SmsQueuedListener {

    private final DispatchSmsUseCase dispatchSms;

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    void onSmsQueued(final SmsQueuedEvent event) {
        dispatchSms.dispatch(event.smsMessageId());
    }
}
