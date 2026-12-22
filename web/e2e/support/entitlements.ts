import { Client } from 'pg';

const JDBC_PREFIX = 'jdbc:';

/** ENT-3: there is no admin screen, so the test gives the paid feature with the same SQL Petar runs. */
export async function allowAiFoodLogging(email: string): Promise<void> {
  const client = new Client(databaseSettings());
  await client.connect();
  try {
    const result = await client.query(
      `INSERT INTO user_entitlement (user_id, entitlement)
       SELECT id, 'AI_FOOD_LOG' FROM user_account WHERE email = $1`,
      [email],
    );
    if (result.rowCount !== 1) {
      throw new Error(`No account for ${email}`);
    }
  } finally {
    await client.end();
  }
}

/** The database the API under test uses; the same variables and defaults as application.yaml. */
function databaseSettings() {
  const { DATABASE_URL = 'jdbc:postgresql://localhost:5433/pft', DATABASE_USERNAME = 'pft', DATABASE_PASSWORD = 'pft' } = process.env;
  const url = new URL(DATABASE_URL.replace(JDBC_PREFIX, ''));
  return { host: url.hostname, port: Number(url.port || 5432), database: url.pathname.slice(1), user: DATABASE_USERNAME, password: DATABASE_PASSWORD };
}
