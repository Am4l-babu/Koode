/**
 * Run the data-retention purge (the same job as Admin → Settings → "Run
 * retention purge"): removes audit logs and verification documents past
 * their retention period, expired sessions and used-up tokens. Each run is
 * recorded in the audit log as a System action.
 *
 *   npm run jobs:retention
 *
 * Schedule it daily, e.g. with cron:
 *   15 3 * * *  cd /srv/koode && npm run jobs:retention >> /var/log/koode-retention.log 2>&1
 */
import { runRetention } from "@/services/admin";
import { db } from "@/lib/db";

runRetention(null)
  .then((r) => {
    console.log(`${new Date().toISOString()} retention purge: ${r.auditLogs} audit logs, ${r.documents} documents, ${r.sessions} sessions, ${r.tokens} tokens removed.`);
  })
  .catch((e) => {
    console.error(`${new Date().toISOString()} retention purge failed:`, e instanceof Error ? e.message : e);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
