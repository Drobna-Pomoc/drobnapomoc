package com.drobnapomoc.drobnapomoc.assignment.adapter.out.visitcode;

import com.drobnapomoc.drobnapomoc.assignment.application.port.out.VisitCodeGenerator;
import org.springframework.stereotype.Component;

import java.security.SecureRandom;

@Component
class SecureRandomVisitCodeGenerator implements VisitCodeGenerator {

    private static final int CODE_BOUND = 10_000;

    private final SecureRandom random = new SecureRandom();

    @Override
    public String generate() {
        return "%04d".formatted(random.nextInt(CODE_BOUND));
    }
}
