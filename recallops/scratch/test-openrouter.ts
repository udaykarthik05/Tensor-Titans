import { loadEnvConfig } from '@next/env';
const projectDir = process.cwd();
loadEnvConfig(projectDir);

async function testOpenRouter() {
  const { openRouterClient } = await import('../src/lib/openrouter/client');
  console.log("Testing OpenRouter API...");
  try {
    const response = await openRouterClient.analyzeIncident(
      {
        title: "Database connection pool exhaustion",
        service: "user-api",
        severity: "critical",
        environment: "production",
        symptoms: "API returning 503",
      },
      "Memory Context: In the past, connection pool exhaustion was caused by an N+1 query in the profile endpoint. Fixed by eager loading and increasing pool to 50."
    );
    
    console.log("Response parsed structure:");
    console.log(JSON.parse(response));
    console.log("✅ OpenRouter works!");
  } catch (error) {
    console.error("❌ OpenRouter failed:", error);
  }
}

testOpenRouter();
