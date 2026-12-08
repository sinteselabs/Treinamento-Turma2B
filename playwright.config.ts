import { defineConfig, devices } from "@playwright/test";
import { urlDoBancoDeTeste } from "./tests/e2e/banco";

// Porta própria para não colidir com um `npm run dev` aberto.
const port = Number(process.env.E2E_PORT ?? 3100);
const baseURL = `http://localhost:${port}`;

export default defineConfig({
  testDir: "tests/e2e",
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  globalSetup: "./tests/e2e/preparar-banco.ts",
  use: { baseURL, trace: "retain-on-failure" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: `npm run build && npm run start -- --port ${port}`,
    url: baseURL,
    reuseExistingServer: false,
    timeout: 180_000,
    // Provedor de autenticação simulado (01-04): o link chega em /dev/caixa-de-entrada.
    env: {
      MESA10_AUTH: "simulado",
      DATABASE_URL: urlDoBancoDeTeste(),
      SUPABASE_URL: "",
      SUPABASE_PUBLISHABLE_KEY: "",
    },
  },
});
