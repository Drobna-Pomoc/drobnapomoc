package com.drobnapomoc.drobnapomoc.notification.adapter.out.sms;

import com.drobnapomoc.drobnapomoc.notification.application.port.out.SmsSendResult;
import com.drobnapomoc.drobnapomoc.notification.application.port.out.SmsSender;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

import java.util.UUID;

/** Stand-in for the SuperVoIP gateway: logs the message instead of sending it. */
@Slf4j
@Component
class LoggingSmsSender implements SmsSender {

    @Override
    public SmsSendResult send(final String phone, final String body) {
        final var providerMessageId = "log-" + UUID.randomUUID();
        log.info("SMS to {} [{}]: {}", phone, providerMessageId, body);
        return new SmsSendResult(providerMessageId);
    }
}
