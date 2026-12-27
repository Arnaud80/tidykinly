import { test } from "node:test";
import assert from "node:assert/strict";
import { createDesignSystemHandler } from "../server/design-system.ts";
const env = {
  VITE_SUPABASE_URL: "http://127.0.0.1:55321",
  VITE_SUPABASE_PUBLISHABLE_KEY: "test-key",
  VITE_APP_ENV: "preprod",
};
test("design-system content requires verified site administration and fails closed", async () => {
  for (const scenario of [
    "anonymous",
    "invalid",
    "member",
    "admin",
    "rpc-error",
  ] as const) {
    let rendered = false;
    const headers: Record<string, string> = {};
    let body: any;
    const client = {
      auth: {
        getUser: async () => ({
          data: {
            user:
              scenario === "invalid"
                ? null
                : { id: "verified", user_metadata: { isAdmin: true } },
          },
          error: null,
        }),
      },
      rpc: async () => ({
        data: { isAdmin: scenario === "admin" },
        error: scenario === "rpc-error" ? new Error("unavailable") : null,
      }),
    };
    const handler = createDesignSystemHandler(env, {
      createClient: (() => client) as any,
      render: () => {
        rendered = true;
        return "<h1>Private reference</h1>";
      },
    });
    const response = {
      statusCode: 0,
      setHeader: (name: string, value: string) => (headers[name] = value),
      end: (value: string) => (body = JSON.parse(value)),
    };
    await handler(
      {
        method: "POST",
        headers:
          scenario === "anonymous" ? {} : { authorization: "Bearer test" },
        body: { language: "fr", isAdmin: true },
      },
      response,
    );
    assert.equal(
      response.statusCode,
      scenario === "admin"
        ? 200
        : scenario === "member"
          ? 403
          : scenario === "rpc-error"
            ? 503
            : 401,
    );
    assert.equal(rendered, scenario === "admin");
    assert.equal(Boolean(body.html), scenario === "admin");
    assert.equal(headers["Cache-Control"], "private, no-store");
  }
});
