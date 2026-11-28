package com.drobnapomoc.drobnapomoc.assignment.application.port.out;

public interface VisitCodeGenerator {

    /** A random 4-digit code, leading zeros kept (e.g. {@code "0427"}). */
    String generate();
}
