package com.drobnapomoc.drobnapomoc.notification.application.port.in;

public interface DispatchSmsUseCase {

    void dispatch(long smsMessageId);
}
