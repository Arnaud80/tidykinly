import { defineConfig } from "vite";
export default defineConfig({
  define: {
    "import.meta.env.VITE_APP_ENV": JSON.stringify(
      process.env.VITE_APP_ENV ||
        (process.env.VERCEL_GIT_COMMIT_REF === "dev"
          ? "preprod"
          : process.env.VERCEL_ENV === "production"
            ? "production"
            : "development"),
    ),
  },
});
