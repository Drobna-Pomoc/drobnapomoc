package com.drobnapomoc.drobnapomoc.notification.domain.event;

/** Published when a message is stored; it is sent after the surrounding transaction commits. */
public record SmsQueuedEvent(long smsMessageId) {
}
