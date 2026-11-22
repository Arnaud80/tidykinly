import { defineConfig, loadEnv } from "vite";
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "VITE_");
  return {
    define: {
      "import.meta.env.VITE_APP_ENV": JSON.stringify(
        process.env.VITE_APP_ENV ||
          env.VITE_APP_ENV ||
          (process.env.VERCEL_GIT_COMMIT_REF === "dev"
            ? "preprod"
            : process.env.VERCEL_ENV === "production"
              ? "production"
              : "development"),
      ),
    },
  };
});
