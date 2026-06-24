import pg from 'pg';
import bcrypt from 'bcryptjs';

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) throw new Error('DATABASE_URL is required');

const email = process.env.DEMO_USER_EMAIL ?? 'ops@example.com';
const password = process.env.DEMO_USER_PASSWORD ?? 'Str0ngPass!2026';
const client = new pg.Client({ connectionString: databaseUrl });

async function main() {
  await client.connect();
  const passwordHash = await bcrypt.hash(password, 12);
  const user = await client.query<{ id: string }>(
    `INSERT INTO users (name, email, password_hash)
     VALUES ('Ops Engineer', lower($1), $2)
     ON CONFLICT (email) DO UPDATE SET name = excluded.name
     RETURNING id`,
    [email, passwordHash]
  );
  const ownerId = user.rows[0].id;

  const servers = [
    ['Payments API', 'payments-api-01.internal', 'eu-west-1', 'production', 'critical'],
    ['Worker Queue', 'worker-queue-03.internal', 'us-east-1', 'production', 'standard'],
    ['Analytics Batch', 'analytics-batch-02.internal', 'af-south-1', 'staging', 'batch']
  ];

  for (const [name, hostname, region, environment, serviceTier] of servers) {
    const inserted = await client.query<{ id: string }>(
      `INSERT INTO servers (owner_id, name, hostname, region, environment, service_tier, status, health_score, cpu_percent, memory_percent, disk_percent, latency_ms, uptime_seconds, last_seen_at)
       VALUES ($1, $2, $3, $4, $5, $6, 'healthy', 92, 22, 44, 51, 80, 86400, now())
       ON CONFLICT (owner_id, hostname) DO UPDATE
       SET name = excluded.name,
           region = excluded.region,
           environment = excluded.environment,
           service_tier = excluded.service_tier,
           updated_at = now()
       RETURNING id`,
      [ownerId, name, hostname, region, environment, serviceTier]
    );
    const serverId = inserted.rows[0]?.id;
    if (serverId) {
      for (let i = 11; i >= 0; i--) {
        await client.query(
          `INSERT INTO metric_samples (owner_id, server_id, cpu_percent, memory_percent, disk_percent, latency_ms, network_rx_kbps, network_tx_kbps, uptime_seconds, sampled_at)
           VALUES ($1, $2, $3, $4, $5, $6, 1200, 900, 86400, now() - ($7::int * interval '5 minutes'))`,
          [ownerId, serverId, 20 + i * 2, 35 + i, 45 + i, 70 + i * 8, i]
        );
      }
    }
  }

  console.log(`Seed complete. Login with ${email} / ${password}`);
}

main()
  .finally(() => client.end())
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
