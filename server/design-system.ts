import { createClient } from "@supabase/supabase-js";
import { metric } from "@vercel/functions";
import { designSystemPage } from "./design-system-view.ts";

type Request = {
  method?: string;
  headers: { authorization?: string };
  body?: unknown;
  [Symbol.asyncIterator]?: () => AsyncIterator<unknown>;
};
type Response = {
  statusCode: number;
  setHeader(name: string, value: string): unknown;
  end(body: string): unknown;
};
export function createDesignSystemHandler(
  env: Record<string, string | undefined>,
  dependencies: {
    createClient?: typeof createClient;
    render?: typeof designSystemPage;
  } = {},
) {
  const clientFactory = dependencies.createClient ?? createClient;
  return async (req: Request, res: Response) => {
    const started = performance.now();
    const respond = (status: number, body: unknown) => {
      metric("design_system.access", 1, {
        outcome:
          status === 200
            ? "allowed"
            : status === 403
              ? "forbidden"
              : status === 401
                ? "unauthenticated"
                : "error",
      });
      metric("design_system.duration_ms", performance.now() - started);
      res.statusCode = status;
      res.setHeader("Content-Type", "application/json");
      res.setHeader("Cache-Control", "private, no-store");
      res.setHeader("Vary", "Authorization");
      res.end(JSON.stringify(body));
    };
    if (req.method !== "POST") {
      res.setHeader("Allow", "POST");
      return respond(405, { error: "method_not_allowed" });
    }
    const authorization = req.headers.authorization;
    if (!authorization?.startsWith("Bearer "))
      return respond(401, { error: "unauthenticated" });
    const url = env.VITE_SUPABASE_URL,
      key = env.VITE_SUPABASE_PUBLISHABLE_KEY;
    if (!url || !key) return respond(503, { error: "unavailable" });
    if (env.VITE_APP_ENV === "preprod" && !["http://127.0.0.1:55321", "http://localhost:55321"].includes(url.endsWith("/") ? url.slice(0,-1) : url)) return respond(503,{error:"unavailable"});
    try {
      let body: any = req.body;
      if (!body) {
        let raw = "";
        for await (const chunk of req as AsyncIterable<unknown>) {
          raw += chunk;
          if (raw.length > 1024)
            return respond(413, { error: "invalid_request" });
        }
        body = JSON.parse(raw);
      }
      if (typeof body === "string") body = JSON.parse(body);
      if (!body || !["fr", "en"].includes(body.language))
        return respond(400, { error: "invalid_request" });
      const client = clientFactory(url, key, {
        global: { headers: { Authorization: authorization } },
        auth: { persistSession: false, autoRefreshToken: false },
      });
      const { data: identity, error: authError } = await client.auth.getUser();
      if (authError || !identity.user)
        return respond(401, { error: "unauthenticated" });
      // The RPC checks the private administrator table; editable user metadata is ignored.
      const { data, error } = await client.rpc("task_catalog", {
        action: "list",
        payload: {},
      });
      if (error) return respond(503, { error: "unavailable" });
      if (data?.isAdmin !== true) return respond(403, { error: "forbidden" });
      return respond(200, {
        html: (dependencies.render ?? designSystemPage)(
          body.language,
          body.paused === true,
          body.reduced === true,
          env.VITE_APP_ENV === "preprod",
        ),
      });
    } catch {
      return respond(503, { error: "unavailable" });
    }
  };
}
