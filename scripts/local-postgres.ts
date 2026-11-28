import EmbeddedPostgres from "embedded-postgres";
import { mkdir } from "node:fs/promises";
await mkdir(".local", { recursive: true });
const pg = new EmbeddedPostgres({
  databaseDir: ".local/postgres",
  user: "onboardflow",
  password: "local-dev-only",
  port: 55432,
  persistent: true,
  createPostgresUser: false,
});
await pg.initialise();
await pg.start();
try {
  await pg.createDatabase("onboardflow");
} catch (e) {
  if (!String(e).includes("already exists")) throw e;
}
console.log(
  "Local PostgreSQL ready on 127.0.0.1:55432. Data persists in .local/postgres.",
);
for (const sig of ["SIGINT", "SIGTERM"] as const)
  process.on(sig, async () => {
    await pg.stop();
    process.exit(0);
  });
setInterval(() => {}, 60000);
