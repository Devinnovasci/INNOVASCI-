// ISCF evaluation adapter contract.
//
// The platform does not define an ISCF wire protocol. This interface is the
// only place a real adapter may be added. When ISCF_API_URL or
// ISCF_SIGNING_SECRET is absent the adapter is disabled and no evaluation
// leaves Supabase. Benchmarks must never execute evaluation code locally.
export type EvaluationRequest = {
  jobId: string;
  submissionId: string;
  benchmarkId: string;
  benchmarkVersion: string;
  datasetVersion: string;
  metricIds: string[];
};

export type EvaluationReceipt = {
  iscfJobReference: string;
  acceptedAt: string;
};

export interface IscfAdapter {
  readonly enabled: boolean;
  dispatch(request: EvaluationRequest): Promise<EvaluationReceipt>;
}

class DisabledIscfAdapter implements IscfAdapter {
  readonly enabled = false;

  dispatch(): Promise<EvaluationReceipt> {
    return Promise.reject(new Error("ISCF is not configured; evaluation cannot run on Supabase or Vercel"));
  }
}

class HttpIscfAdapter implements IscfAdapter {
  readonly enabled = true;

  constructor(private readonly baseUrl: string, private readonly secret: string) {}

  async dispatch(request: EvaluationRequest): Promise<EvaluationReceipt> {
    const response = await fetch(`${this.baseUrl.replace(/\/$/, "")}/v1/evaluations`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-iscf-signature": this.secret },
      body: JSON.stringify(request),
      signal: AbortSignal.timeout(15000),
    });
    if (!response.ok) throw new Error(`ISCF rejected the evaluation job (${response.status})`);
    const body = (await response.json()) as { job_reference?: unknown; accepted_at?: unknown };
    if (typeof body.job_reference !== "string" || !body.job_reference) throw new Error("ISCF returned no job reference");
    return { iscfJobReference: body.job_reference, acceptedAt: typeof body.accepted_at === "string" ? body.accepted_at : new Date().toISOString() };
  }
}

export function iscfAdapter(): IscfAdapter {
  const baseUrl = Deno.env.get("ISCF_API_URL");
  const secret = Deno.env.get("ISCF_SIGNING_SECRET");
  return baseUrl && secret ? new HttpIscfAdapter(baseUrl, secret) : new DisabledIscfAdapter();
}
