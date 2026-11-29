package com.pftapp.adapters.persistence;

import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.Assumptions;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.jdbc.datasource.DriverManagerDataSource;
import org.testcontainers.DockerClientFactory;
import org.testcontainers.postgresql.PostgreSQLContainer;

import javax.sql.DataSource;

/**
 * A real PostgreSQL for persistence tests (DAT-3), migrated once per test run.
 * Uses Testcontainers when Docker runs; otherwise the database in PFT_TEST_DATABASE_URL
 * (with PFT_TEST_DATABASE_USERNAME and PFT_TEST_DATABASE_PASSWORD); otherwise the tests are skipped.
 */
public final class TestDatabase {

    private static DataSource dataSource;

    private TestDatabase() {
    }

    public static synchronized JdbcClient freshJdbcClient() {
        if (dataSource == null) {
            dataSource = startDatabase();
            migrate(dataSource);
        }
        JdbcClient jdbc = JdbcClient.create(dataSource);
        jdbc.sql("TRUNCATE user_account, login_attempt CASCADE").update();
        return jdbc;
    }

    private static DataSource startDatabase() {
        String url = System.getenv("PFT_TEST_DATABASE_URL");
        if (url != null) {
            return new DriverManagerDataSource(url, System.getenv("PFT_TEST_DATABASE_USERNAME"),
                    System.getenv("PFT_TEST_DATABASE_PASSWORD"));
        }
        Assumptions.assumeTrue(DockerClientFactory.instance().isDockerAvailable(), "Needs Docker or PFT_TEST_DATABASE_URL");
        PostgreSQLContainer postgres = new PostgreSQLContainer("postgres:17-alpine");
        postgres.start();
        return new DriverManagerDataSource(postgres.getJdbcUrl(), postgres.getUsername(), postgres.getPassword());
    }

    private static void migrate(DataSource dataSource) {
        Flyway flyway = Flyway.configure().dataSource(dataSource).cleanDisabled(false).load();
        flyway.clean();
        flyway.migrate();
    }
}
