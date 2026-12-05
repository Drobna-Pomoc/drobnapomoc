package com.drobnapomoc.drobnapomoc.auth.application.port.in;

import com.drobnapomoc.drobnapomoc.auth.application.command.RegisterUserCommand;
import com.drobnapomoc.drobnapomoc.auth.domain.Account;

public interface RegisterUserUseCase {

    Account register(RegisterUserCommand command);
}
