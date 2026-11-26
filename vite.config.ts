import { defineConfig, loadEnv } from "vite";
import { createHouseImageHandler } from "./server/house-images.mjs";
import { createInvitationHandler } from "./server/invitations.mjs";
import { createInvitationSignupHandler } from "./server/invitation-signup.mjs";
export default defineConfig(({ mode }) => {
  const env = { ...loadEnv(mode, process.cwd(), ""), ...process.env };
  return {
    plugins: [{
      name: "local-household-invitations",
      configureServer(server) {
        const handler = createInvitationHandler({ ...env, LOCAL_APP_ORIGIN: `http://127.0.0.1:${server.config.server.port || 5173}` });
        server.middlewares.use("/api/invitations", handler);
        server.middlewares.use("/api/invitation-signup", createInvitationSignupHandler(env));
        server.middlewares.use("/api/house-images", createHouseImageHandler(env));
      },
    }],
    define: {
      "import.meta.env.VITE_APP_ENV": JSON.stringify(
        process.env.VITE_APP_ENV ||
          env.VITE_APP_ENV ||
          (process.env.VERCEL_GIT_COMMIT_REF === "develop"
            ? "preprod"
            : process.env.VERCEL_ENV === "production"
              ? "production"
              : "development"),
      ),
    },
  };
});
