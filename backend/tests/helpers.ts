import http from "node:http";
import type { AddressInfo } from "node:net";

/** Starts the real Express app on a random port. The database is deliberately unreachable:
 *  these tests only check access control and fail-closed behaviour, which happen before any query. */
export async function startApp() {
  process.env.DATABASE_URL ||= "postgres://nobody:nobody@127.0.0.1:1/none";
  const { app } = await import("../src/app");
  const { pool } = await import("../src/db");
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  return {
    base,
    async call(method: string, path: string, body?: unknown, headers: Record<string, string> = {}) {
      const res = await fetch(base + path, {
        method,
        headers: { "content-type": "application/json", ...headers },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      return res.status;
    },
    async stop() {
      server.close();
      await pool.end().catch(() => {});
    },
  };
}
