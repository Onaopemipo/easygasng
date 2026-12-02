import test from "node:test";
import assert from "node:assert/strict";
import { Pool } from "pg";
import { readFile, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFile, spawn } from "node:child_process";
import { promisify } from "node:util";
import { id } from "../apps/web/lib/auth";
import { type DB } from "../apps/web/lib/db";
import { paymentRecoveryFixture } from "./helpers/payment-recovery-fixture";
import {
  createPostgresBackup,
  verifyPostgresBackup,
  restorePostgresBackup,
} from "../apps/web/lib/postgres-backup";
const enabled =
  process.env.EASYGAS_ENABLE_LOCAL_PG_TESTS === "yes" &&
  !!process.env.EASYGAS_TEST_POSTGRES_URL;
test(
  "LOCAL02-OPERATIONS: stopped/restarted worker preserves records; authenticated backup restores every canonical table and rejects wrong keys and active targets",
  { skip: enabled ? false : "Disposable PostgreSQL not enabled" },
  async () => {
    const base = new URL(process.env.EASYGAS_TEST_POSTGRES_URL!);
    assert(["localhost", "127.0.0.1"].includes(base.hostname));
    assert(base.pathname.startsWith("/easygas_test"));
    assert(!process.env.DATABASE_URL);
    const tag = id().replaceAll("-", ""),
      sourceName = "easygas_test_recovery_" + tag,
      targetName = "easygas_restore_recovery_" + tag;
    const admin = new Pool({ connectionString: String(base), max: 1 });
    await admin.query(`CREATE DATABASE ${sourceName}`);
    await admin.query(`CREATE DATABASE ${targetName}`);
    const sourceUrl = new URL(base);
    sourceUrl.pathname = "/" + sourceName;
    const targetUrl = new URL(base);
    targetUrl.pathname = "/" + targetName;
    const source = new Pool({
        connectionString: String(sourceUrl),
        max: 1,
        options: "-c search_path=easygas_private,pg_catalog",
      }),
      target = new Pool({ connectionString: String(targetUrl), max: 1 });
    const dir = await mkdtemp(join(tmpdir(), "easygas-local02-recovery-"));
    const db: DB = {
      query: (q, p) => source.query(q, p),
      exec: (q) => source.query(q),
      transaction: async (fn) => {
        const c = await source.connect();
        try {
          await c.query("BEGIN");
          const r = await fn({
            query: (q, p) => c.query(q, p),
            exec: (q) => c.query(q),
          });
          await c.query("COMMIT");
          return r;
        } catch (e) {
          await c.query("ROLLBACK");
          throw e;
        } finally {
          c.release();
        }
      },
    };
    try {
      await source.query(await readFile("database/bootstrap.sql", "utf8"));
      const f = await paymentRecoveryFixture(db),
        credit = await f.request();
      await f.approve(credit.id);
      const env = {
        ...process.env,
        DATABASE_URL: String(sourceUrl),
        EASYGAS_BACKGROUND_JOBS: "false",
        EASYGAS_PAYSTACK_ENABLED: "false",
        EASYGAS_PAYSTACK_REFUNDS_ENABLED: "false",
        EASYGAS_EMAIL_ENABLED: "false",
        EASYGAS_SMS_ENABLED: "false",
        EASYGAS_WHATSAPP_ENABLED: "false",
        EASYGAS_PREVIEW: "false",
        APP_URL: "http://127.0.0.1:3003",
      };
      const child = spawn(
        process.execPath,
        ["--import", "tsx", "scripts/worker.ts", "--watch"],
        { env, stdio: ["ignore", "pipe", "pipe"] },
      );
      let stdout = "",
        stderr = "";
      child.stderr.on("data", (chunk) => (stderr += chunk));
      const exited = new Promise<number | null>((resolve, reject) => {
        child.once("error", reject);
        child.once("exit", resolve);
      });
      let timer: ReturnType<typeof setTimeout>;
      try {
        await new Promise<void>((resolve, reject) => {
          timer = setTimeout(
            () => reject(new Error("Worker did not complete a bounded cycle")),
            15000,
          );
          child.stdout.on("data", (chunk) => {
            stdout += chunk;
            if (stdout.includes('"status":"completed"')) resolve();
          });
        });
        child.kill("SIGTERM");
        const code = await Promise.race([
          exited,
          new Promise((_, reject) =>
            setTimeout(
              () => reject(new Error("Worker did not stop gracefully")),
              5000,
            ),
          ),
        ]);
        assert.equal(code, 0, stderr);
      } finally {
        clearTimeout(timer!);
        if (child.exitCode === null) child.kill("SIGTERM");
      }
      const once = await promisify(execFile)(
        process.execPath,
        ["--import", "tsx", "scripts/worker.ts", "--once"],
        { env, timeout: 15000, maxBuffer: 200000 },
      );
      assert.match(once.stdout, /"status":"completed"/);
      const pass = "Fixture-authenticated-backup-only-" + tag,
        file = join(dir, "backup.enc");
      await createPostgresBackup(String(sourceUrl), file, pass);
      assert.equal(
        (await verifyPostgresBackup(file, pass)).authenticated,
        true,
      );
      await assert.rejects(() =>
        verifyPostgresBackup(file, "wrong-fixture-key-123!"),
      );
      assert.equal(
        (await restorePostgresBackup(file, pass, String(targetUrl), targetName))
          .restored,
        true,
      );
      const tables = (
        await source.query(
          "SELECT tablename FROM pg_tables WHERE schemaname='easygas_private' ORDER BY tablename",
        )
      ).rows;
      assert(tables.length > 100);
      for (const { tablename: t } of tables) {
        assert(/^[a-z0-9_]+$/.test(t));
        const q = `SELECT COALESCE(jsonb_agg(to_jsonb(t) ORDER BY to_jsonb(t)::text),'[]'::jsonb) AS rows FROM easygas_private.${t} t`;
        assert.deepEqual(
          (await target.query(q)).rows,
          (await source.query(q)).rows,
          t,
        );
      }
      assert.equal(
        (
          await target.query(
            "SELECT state FROM easygas_private.payment_refunds",
          )
        ).rows[0].state,
        "approved",
      );
      await assert.rejects(
        () => restorePostgresBackup(file, pass, String(targetUrl), targetName),
        /not empty/,
      );
      await assert.rejects(
        () => restorePostgresBackup(file, pass, String(sourceUrl), sourceName),
        /dedicated easygas_restore/,
      );
    } finally {
      await source.end();
      await target.end();
      await admin.query(`DROP DATABASE ${targetName}`);
      await admin.query(`DROP DATABASE ${sourceName}`);
      await admin.end();
      await rm(dir, { recursive: true, force: true });
    }
  },
);
