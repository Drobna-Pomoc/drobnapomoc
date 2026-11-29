package com.drobnapomoc.drobnapomoc.notification.application.port.in;

public interface DispatchSmsUseCase {

    /** Sends a stored message and records the outcome; never throws because of the gateway. */
    void dispatch(long smsMessageId);
}
