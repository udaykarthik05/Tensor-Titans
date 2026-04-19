// ==========================================
// Hindsight Cloud Memory Client
// API-based integration for incident memory
// ==========================================

const HINDSIGHT_API_URL = process.env.HINDSIGHT_API_URL || "https://api.hindsight.dev/v1";
const HINDSIGHT_API_KEY = process.env.HINDSIGHT_API_KEY || "";

interface HindsightMemory {
  id: string;
  content: string;
  metadata: Record<string, unknown>;
  similarity: number;
  created_at: string;
}

interface HindsightStoreRequest {
  content: string;
  metadata?: Record<string, unknown>;
  namespace?: string;
}

interface HindsightSearchRequest {
  query: string;
  top_k?: number;
  namespace?: string;
  filter?: Record<string, unknown>;
}

class HindsightClient {
  private apiUrl: string;
  private apiKey: string;

  constructor() {
    this.apiUrl = HINDSIGHT_API_URL;
    this.apiKey = HINDSIGHT_API_KEY;
  }

  private async request(endpoint: string, options: RequestInit = {}) {
    const url = `${this.apiUrl}${endpoint}`;

    try {
      const response = await fetch(url, {
        ...options,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${this.apiKey}`,
          ...options.headers,
        },
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error(`Hindsight API error: ${response.status} - ${errorText}`);
        return null;
      }

      return await response.json();
    } catch (error) {
      console.error("Hindsight API request failed:", error);
      return null;
    }
  }

  /**
   * Store incident memory in Hindsight
   */
  async storeMemory(data: HindsightStoreRequest): Promise<HindsightMemory | null> {
    const result = await this.request("/retain", {
      method: "POST",
      body: JSON.stringify({
        content: data.content,
        metadata: data.metadata || {},
        namespace: data.namespace || "incidents",
      }),
    });

    return result;
  }

  /**
   * Search for similar incidents in memory
   */
  async searchMemories(data: HindsightSearchRequest): Promise<HindsightMemory[]> {
    const result = await this.request("/recall", {
      method: "POST",
      body: JSON.stringify({
        query: data.query,
        top_k: data.top_k || 5,
        namespace: data.namespace || "incidents",
        filter: data.filter || {},
      }),
    });

    if (!result || (!Array.isArray(result.memories) && !Array.isArray(result.results))) {
      // Return fallback with seed data if Hindsight is not configured
      return this.getFallbackMemories(data.query);
    }

    return result.memories || result.results || [];
  }

  /**
   * Store a resolved incident as a memory entry
   */
  async storeIncidentMemory(incident: {
    title: string;
    service: string;
    severity: string;
    environment: string;
    symptoms: string;
    root_cause: string;
    resolution: string;
    failed_attempts?: string;
    lessons_learned?: string;
    runbook?: string;
    prevention?: string;
  }): Promise<HindsightMemory | null> {
    const content = this.formatIncidentForMemory(incident);

    return this.storeMemory({
      content,
      metadata: {
        type: "resolved_incident",
        service: incident.service,
        severity: incident.severity,
        environment: incident.environment,
        root_cause: incident.root_cause,
        timestamp: new Date().toISOString(),
      },
      namespace: "incidents",
    });
  }

  /**
   * Search for similar past incidents
   */
  async findSimilarIncidents(incident: {
    title: string;
    service: string;
    symptoms: string;
    logs?: string;
  }): Promise<HindsightMemory[]> {
    const query = `Service: ${incident.service}. Issue: ${incident.title}. Symptoms: ${incident.symptoms}${incident.logs ? `. Logs: ${incident.logs.substring(0, 500)}` : ""}`;

    return this.searchMemories({
      query,
      top_k: 5,
      namespace: "incidents",
    });
  }

  private formatIncidentForMemory(incident: {
    title: string;
    service: string;
    severity: string;
    environment: string;
    symptoms: string;
    root_cause: string;
    resolution: string;
    failed_attempts?: string;
    lessons_learned?: string;
    runbook?: string;
    prevention?: string;
  }): string {
    return `
INCIDENT: ${incident.title}
SERVICE: ${incident.service}
SEVERITY: ${incident.severity}
ENVIRONMENT: ${incident.environment}
SYMPTOMS: ${incident.symptoms}
ROOT CAUSE: ${incident.root_cause}
RESOLUTION: ${incident.resolution}
${incident.failed_attempts ? `FAILED ATTEMPTS: ${incident.failed_attempts}` : ""}
${incident.lessons_learned ? `LESSONS LEARNED: ${incident.lessons_learned}` : ""}
${incident.runbook ? `RUNBOOK: ${incident.runbook}` : ""}
${incident.prevention ? `PREVENTION: ${incident.prevention}` : ""}
    `.trim();
  }

  /**
   * Fallback seed memories for demo when Hindsight API is not configured
   */
  private getFallbackMemories(query: string): HindsightMemory[] {
    const seedMemories = getSeedMemories();
    const queryLower = query.toLowerCase();

    // Simple keyword matching for fallback
    const scored = seedMemories.map((memory) => {
      const contentLower = memory.content.toLowerCase();
      const metaStr = JSON.stringify(memory.metadata).toLowerCase();
      let score = 0;

      const queryWords = queryLower.split(/\s+/).filter((w) => w.length > 3);
      for (const word of queryWords) {
        if (contentLower.includes(word)) score += 0.15;
        if (metaStr.includes(word)) score += 0.1;
      }

      // Service name matching bonus
      if (memory.metadata.service && queryLower.includes(String(memory.metadata.service).toLowerCase())) {
        score += 0.3;
      }

      return { ...memory, similarity: Math.min(score, 0.95) };
    });

    return scored
      .filter((m) => m.similarity > 0.1)
      .sort((a, b) => b.similarity - a.similarity)
      .slice(0, 5);
  }
}

// ==========================================
// Seed Memory Data
// ==========================================
function getSeedMemories(): HindsightMemory[] {
  return [
    {
      id: "seed-001",
      content: `INCIDENT: Database connection pool exhaustion causing API timeouts
SERVICE: user-api
SEVERITY: critical
ENVIRONMENT: production
SYMPTOMS: API response times exceeding 30s, connection timeout errors, 503 errors across all endpoints
ROOT CAUSE: A recent deployment introduced an N+1 query pattern in the user profile endpoint, causing each request to open multiple database connections without proper pooling. The connection pool (max 20) was exhausted within minutes of the deploy.
RESOLUTION: Rolled back the deployment, then fixed the N+1 query by implementing eager loading with JOIN queries. Increased connection pool to 50 and added connection timeout of 5s.
FAILED ATTEMPTS: Tried restarting the API pods (connections were re-exhausted within seconds). Tried increasing pool to 30 (insufficient for the query pattern).
LESSONS LEARNED: Add connection pool monitoring alerts. Require load testing for any endpoint changes. Add N+1 query detection to CI pipeline.
PREVENTION: Added pgbouncer as connection pooler, set up alerts for pool utilization > 70%, added automated load tests to deployment pipeline.`,
      metadata: {
        type: "resolved_incident",
        service: "user-api",
        severity: "critical",
        environment: "production",
        root_cause: "N+1 query pattern exhausting database connection pool",
        timestamp: "2025-12-15T08:30:00Z",
      },
      similarity: 0,
      created_at: "2025-12-15T08:30:00Z",
    },
    {
      id: "seed-002",
      content: `INCIDENT: Redis memory overflow causing cache failures and degraded performance
SERVICE: cache-service
SEVERITY: high
ENVIRONMENT: production
SYMPTOMS: Cache hit rate dropped from 95% to 20%, Redis memory usage at 100%, OOM killer triggered, services falling back to database causing cascading slowdowns
ROOT CAUSE: A background job was writing large serialized objects (>10MB each) to Redis without TTL, accumulating over 72 hours until memory was exhausted. The job was added in a recent feature update without cache eviction policy review.
RESOLUTION: Identified and fixed the background job to use proper TTL (1 hour) and size limits (max 1MB per key). Flushed stale keys, implemented LRU eviction policy as safety net.
FAILED ATTEMPTS: Tried increasing Redis memory (just delayed the problem). Tried restarting Redis (lost all cache, caused thundering herd).
LESSONS LEARNED: All Redis writes must have TTL. Implement key size limits. Monitor Redis memory usage with alerts at 70% threshold.
PREVENTION: Added Redis memory alerts, enforced TTL requirement in code review checklist, added maxmemory-policy allkeys-lru.`,
      metadata: {
        type: "resolved_incident",
        service: "cache-service",
        severity: "high",
        environment: "production",
        root_cause: "Background job writing large objects to Redis without TTL",
        timestamp: "2026-01-22T14:15:00Z",
      },
      similarity: 0,
      created_at: "2026-01-22T14:15:00Z",
    },
    {
      id: "seed-003",
      content: `INCIDENT: Kubernetes pod crash loop due to OOMKilled in payment service
SERVICE: payment-service
SEVERITY: critical
ENVIRONMENT: production
SYMPTOMS: Payment processing failing, pods restarting every 2-3 minutes, OOMKilled status in pod events, memory usage spiking to limit before crash
ROOT CAUSE: Memory leak in the payment webhook handler. Each incoming webhook spawned a goroutine that held references to large request bodies, preventing garbage collection. Under high traffic (Black Friday), memory accumulated faster than GC could reclaim.
RESOLUTION: Fixed memory leak by properly closing request bodies and limiting concurrent webhook processing with a semaphore (max 50 concurrent). Increased pod memory limit from 512MB to 1GB as interim measure.
FAILED ATTEMPTS: Tried increasing replicas (all pods eventually crashed). Tried setting memory limit to 2GB (just delayed crash).
LESSONS LEARNED: Memory profiling should be part of pre-deployment checklist for high-traffic services. Need circuit breaker patterns for webhook handlers.
PREVENTION: Added memory profiling to CI, implemented circuit breaker, set up pod restart alerts, added memory usage Grafana dashboard.`,
      metadata: {
        type: "resolved_incident",
        service: "payment-service",
        severity: "critical",
        environment: "production",
        root_cause: "Memory leak in webhook handler causing OOMKilled",
        timestamp: "2026-02-10T22:45:00Z",
      },
      similarity: 0,
      created_at: "2026-02-10T22:45:00Z",
    },
    {
      id: "seed-004",
      content: `INCIDENT: SSL certificate expiration causing complete service outage
SERVICE: api-gateway
SEVERITY: critical
ENVIRONMENT: production
SYMPTOMS: All HTTPS requests returning SSL errors, browser showing NET::ERR_CERT_DATE_INVALID, complete customer-facing outage, monitoring showing 100% error rate
ROOT CAUSE: The wildcard SSL certificate for *.example.com expired. The automatic renewal via cert-manager failed silently due to a DNS challenge configuration change made 3 months ago. No one noticed the renewal failures in logs.
RESOLUTION: Manually generated and installed new certificate using certbot DNS challenge. Fixed cert-manager DNS challenge configuration. Set up certificate expiration monitoring.
FAILED ATTEMPTS: Tried restarting ingress controller (didn't help - cert was expired on disk). Tried using the backup cert (it was also expired).
LESSONS LEARNED: Certificate expiration must have multi-channel alerts (email, Slack, PagerDuty). Backup certificates must be validated regularly. DNS changes must trigger cert-manager validation.
PREVENTION: Added certificate expiration monitoring at 30/14/7/1 day thresholds, added cert-manager health check to monitoring, created runbook for certificate emergencies.`,
      metadata: {
        type: "resolved_incident",
        service: "api-gateway",
        severity: "critical",
        environment: "production",
        root_cause: "SSL certificate expiration due to failed auto-renewal",
        timestamp: "2026-03-05T03:20:00Z",
      },
      similarity: 0,
      created_at: "2026-03-05T03:20:00Z",
    },
    {
      id: "seed-005",
      content: `INCIDENT: Deployment pipeline deploying wrong Docker image tag to production
SERVICE: order-service
SEVERITY: high
ENVIRONMENT: production
SYMPTOMS: Orders failing with 500 errors, new API endpoints returning 404, Sentry showing undefined method errors, logs showing version mismatch
ROOT CAUSE: CI/CD pipeline had a race condition where two parallel builds (main branch and hotfix branch) wrote to the same Docker tag 'latest'. The hotfix build completed last and overwrote the intended release image. Production pulled the hotfix image which was for a different branch.
RESOLUTION: Rolled back to previous known-good image tag. Fixed CI/CD to use unique immutable tags (git SHA based). Removed usage of 'latest' tag entirely.
FAILED ATTEMPTS: Tried redeploying (pulled the same wrong image). Tried rebuilding image (took 15 min, extended outage).
LESSONS LEARNED: Never use mutable Docker tags (latest, stable) in production. Always use immutable, version-specific tags. CI/CD must validate image contents before deployment.
PREVENTION: Enforced immutable tags in pipeline, added image validation step, added deployment verification smoke tests, created rollback automation.`,
      metadata: {
        type: "resolved_incident",
        service: "order-service",
        severity: "high",
        environment: "production",
        root_cause: "Race condition in CI/CD pipeline using mutable Docker tags",
        timestamp: "2026-03-18T16:30:00Z",
      },
      similarity: 0,
      created_at: "2026-03-18T16:30:00Z",
    },
    {
      id: "seed-006",
      content: `INCIDENT: Elasticsearch cluster going red causing search and logging failures
SERVICE: search-service
SEVERITY: high
ENVIRONMENT: production
SYMPTOMS: Search returning empty results, Kibana dashboards not loading, log ingestion backed up, disk usage 95% on data nodes
ROOT CAUSE: Index lifecycle management (ILM) policy was misconfigured after a cluster upgrade. Old indices were not being deleted, causing disk space exhaustion. When disk hit 95%, Elasticsearch set all indices to read-only as a protective measure.
RESOLUTION: Deleted old indices (>30 days) to free disk space. Fixed ILM policy to properly rotate and delete indices. Released read-only lock on active indices. Added disk space monitoring.
FAILED ATTEMPTS: Tried increasing disk size (took 2 hours for EBS resize). Tried force-merging indices (failed due to read-only lock).
LESSONS LEARNED: ILM policies must be verified after any cluster upgrade. Disk space alerts should trigger at 75% to allow time for remediation.
PREVENTION: Added disk usage alerts at 75/85/90%, created ILM policy validation in post-upgrade checklist, automated old index cleanup.`,
      metadata: {
        type: "resolved_incident",
        service: "search-service",
        severity: "high",
        environment: "production",
        root_cause: "Elasticsearch ILM misconfiguration causing disk exhaustion",
        timestamp: "2026-01-08T11:00:00Z",
      },
      similarity: 0,
      created_at: "2026-01-08T11:00:00Z",
    },
    {
      id: "seed-007",
      content: `INCIDENT: Microservice circuit breaker cascade causing system-wide degradation
SERVICE: notification-service
SEVERITY: critical
ENVIRONMENT: production
SYMPTOMS: Email and push notifications not sending, multiple downstream services timing out, circuit breakers tripping across 8 services, customer complaints about missing order confirmations
ROOT CAUSE: Notification service's SMTP provider had an outage. Without proper timeout configuration, the notification service threads were blocked waiting for SMTP responses (default 30s timeout). This caused the notification service to stop responding to health checks, triggering cascading failures in services that depended on it synchronously.
RESOLUTION: Made notification sending fully asynchronous via message queue (RabbitMQ). Added proper timeouts (5s) and circuit breakers to SMTP client. Implemented retry with exponential backoff. Made notification failures non-blocking for upstream services.
FAILED ATTEMPTS: Tried switching to backup SMTP provider (configuration was outdated). Tried restarting notification service (immediately blocked again).
LESSONS LEARNED: External service calls must always have timeouts and circuit breakers. Notifications should never be synchronous. Need fallback providers for critical external services.
PREVENTION: Implemented async notification queue, added SMTP provider health monitoring, configured fallback SMTP provider, added circuit breaker dashboards.`,
      metadata: {
        type: "resolved_incident",
        service: "notification-service",
        severity: "critical",
        environment: "production",
        root_cause: "Synchronous SMTP calls without timeout causing cascading failures",
        timestamp: "2026-02-28T09:15:00Z",
      },
      similarity: 0,
      created_at: "2026-02-28T09:15:00Z",
    },
    {
      id: "seed-008",
      content: `INCIDENT: API rate limiting misconfiguration blocking legitimate traffic
SERVICE: auth-service
SEVERITY: high
ENVIRONMENT: production
SYMPTOMS: Users unable to login, rate limit errors (429) for legitimate requests, mobile app showing authentication errors, support tickets flooding in
ROOT CAUSE: During a security review, rate limiting was tightened from 100 req/min per IP to 10 req/min per IP. However, the mobile app sends multiple auth-related requests per login (token refresh, profile fetch, permissions check). All mobile users behind carrier NAT shared IPs, causing legitimate users to hit limits.
RESOLUTION: Changed rate limiting strategy from per-IP to per-user (using auth token). Increased unauthenticated rate limit to 30 req/min. Added rate limit headers (X-RateLimit-Remaining) so clients can adapt. Allowlisted known mobile carrier NAT ranges.
FAILED ATTEMPTS: Tried increasing per-IP limit to 50 (still insufficient for shared NAT). Tried disabling rate limiting entirely (security team objected).
LESSONS LEARNED: Rate limiting changes need traffic analysis before deployment. Must consider NAT and shared IP scenarios. Mobile apps need rate limit awareness.
PREVENTION: Added rate limit change approval process, implemented per-user rate limiting as default, added rate limit monitoring dashboard, created pre-deployment traffic analysis checklist.`,
      metadata: {
        type: "resolved_incident",
        service: "auth-service",
        severity: "high",
        environment: "production",
        root_cause: "Rate limiting misconfiguration blocking legitimate users behind NAT",
        timestamp: "2026-04-02T13:45:00Z",
      },
      similarity: 0,
      created_at: "2026-04-02T13:45:00Z",
    },
  ];
}

export const hindsightClient = new HindsightClient();
