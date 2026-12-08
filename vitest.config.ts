import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

// Die Zeit-Tests (quick-return-times, stats) setzen eine UTC-Systemzeitzone
// voraus (Vercel/Docker-Standard). Ohne Pinning schlagen sie auf Rechnern mit
// anderer lokaler Zeitzone (z. B. Europe/Berlin) fehl, siehe docs/ bzw. README.
process.env.TZ = "UTC";

export default defineConfig({
  plugins: [react()],
  resolve: {
    tsconfigPaths: true,
  },
  test: {
    environment: "node",
    include: ["src/**/*.test.{ts,tsx}"],
    passWithNoTests: true,
  },
});
