package com.drobnapomoc.drobnapomoc;

import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Primary;
import org.testcontainers.postgresql.PostgreSQLContainer;
import org.testcontainers.utility.DockerImageName;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;

@TestConfiguration(proxyBeanMethods = false)
public class TestcontainersConfiguration {

	private static final Instant TEST_NOW = Instant.parse("2026-11-23T11:00:00Z");

	@Bean
	@ServiceConnection
	PostgreSQLContainer postgresContainer() {
		return new PostgreSQLContainer(DockerImageName.parse("postgres:18.6-alpine3.24"));
	}

	@Bean
	@Primary
	Clock testClock() {
		return Clock.fixed(TEST_NOW, ZoneOffset.UTC);
	}

}
