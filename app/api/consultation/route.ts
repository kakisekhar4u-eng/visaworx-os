import { NextResponse } from "next/server";
import { consultationRequestSchema } from "../../../common/validation/consultation";

// ADR-003: the website passes consultation requests to an existing
// configurable destination only — no CRM, no local persistence.
// Configure CONSULTATION_WEBHOOK_URL with the destination endpoint.
export async function POST(request: Request) {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "invalid_json" }, { status: 400 });
  }

  const parsed = consultationRequestSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: "invalid_request" }, { status: 400 });
  }

  const destination = process.env.VISAWORX_CONSULTATION_DESTINATION;
  if (!destination || !/^https?:\/\//.test(destination)) {
    // Delivery needs an HTTP(S) endpoint (an email address alone cannot be
    // delivered to from here). Never pretend delivery worked: the client
    // shows an honest failure with a direct-email fallback.
    console.error(
      "consultation delivery skipped: VISAWORX_CONSULTATION_DESTINATION is not an HTTP(S) endpoint",
    );
    return NextResponse.json({ ok: false, error: "not_configured" }, { status: 503 });
  }

  try {
    const response = await fetch(destination, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        source: "visaworx-web",
        receivedAt: new Date().toISOString(),
        ...parsed.data,
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) {
      throw new Error(`destination responded ${response.status}`);
    }
  } catch (error) {
    // Log only the failure cause — never the request fields (personal data).
    console.error(
      "consultation delivery failed:",
      error instanceof Error ? error.message : "unknown error",
    );
    return NextResponse.json({ ok: false, error: "delivery_failed" }, { status: 502 });
  }

  return NextResponse.json({
    ok: true,
    reference: parsed.data.requestId.slice(0, 8).toUpperCase(),
  });
}
