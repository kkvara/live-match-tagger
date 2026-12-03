import { defineConfig, devices } from '@playwright/test'
export default defineConfig({
  testDir: './tests/e2e',
  timeout: 45000,
  fullyParallel: true,
  use: {
    baseURL: 'http://127.0.0.1:4173/live-match-tagger/',
    trace: 'retain-on-failure',
  },
  webServer: {
    command:
      'vite preview --base /live-match-tagger/ --host 127.0.0.1 --port 4173 --strictPort',
    url: 'http://127.0.0.1:4173/live-match-tagger/',
    reuseExistingServer: !process.env.CI,
  },
  projects: [
    { name: 'Desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'Android simulato', use: { ...devices['Pixel 7'] } },
    { name: 'iPhone simulato', use: { ...devices['iPhone 13'] } },
  ],
})
