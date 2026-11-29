package com.pftapp.app;

import org.springframework.test.context.DynamicPropertyRegistry;
import org.testcontainers.DockerClientFactory;
import org.testcontainers.postgresql.PostgreSQLContainer;

/**
 * A real PostgreSQL for API tests (DAT-3): Testcontainers when Docker runs, otherwise the database in
 * PFT_TEST_DATABASE_URL. {@link #isAvailable()} lets tests skip when there is neither.
 */
final class TestPostgres {

    private static PostgreSQLContainer container;

    private TestPostgres() {
    }

    static boolean isAvailable() {
        return System.getenv("PFT_TEST_DATABASE_URL") != null || DockerClientFactory.instance().isDockerAvailable();
    }

    static synchronized void register(DynamicPropertyRegistry registry) {
        String url = System.getenv("PFT_TEST_DATABASE_URL");
        if (url != null) {
            registry.add("spring.datasource.url", () -> url);
            registry.add("spring.datasource.username", () -> System.getenv("PFT_TEST_DATABASE_USERNAME"));
            registry.add("spring.datasource.password", () -> System.getenv("PFT_TEST_DATABASE_PASSWORD"));
            return;
        }
        if (container == null) {
            container = new PostgreSQLContainer("postgres:17-alpine");
            container.start();
        }
        registry.add("spring.datasource.url", container::getJdbcUrl);
        registry.add("spring.datasource.username", container::getUsername);
        registry.add("spring.datasource.password", container::getPassword);
    }
}
