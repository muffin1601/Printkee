import { NextResponse } from "next/server";

/**
 * Server-side bridge from every Printkee lead form to the central CRM's
 * /api/printkee/capture-lead endpoint (the CRM records them with source "Printkee").
 * The API key stays on the server.
 *
 * Payloads that arrive here:
 *   ContactForm / EnquiryModal hosts  → { name, company, email, phone, requirement, productName?, productCode?, formName }
 *   Chatbot                           → { productType, quantity, budgetRange, location, email, phone, source }
 *   Brand catalogue                   → { name, company, email, phone, source, productName, formName }
 *   Customize (PDF export)            → { companyname, phone, message, sizes, formName }
 * plus `pageUrl` from submitLead / the Customize flow.
 */
const value = (v) => (v === undefined || v === null || String(v).trim() === "" ? "" : String(v).trim());

const normalizeLead = (body = {}) => {
  const details = [];
  const add = (label, v) => {
    const val = value(v);
    if (val) details.push(`${label}: ${val}`);
  };
  add("Budget", body.budgetRange);
  // Customize flow sends sizes as a JSON string; skip the empty "{}" case.
  const sizes = value(body.sizes);
  if (sizes && sizes !== "{}") add("Sizes", sizes);

  const requirement = value(body.requirement) || value(body.message);
  return {
    // `companyname` is the Customize flow's only identifier.
    name: value(body.name) || value(body.companyname) || "Website visitor",
    company: value(body.company) || value(body.companyname),
    email: value(body.email),
    phone: value(body.phone),
    location: value(body.location),
    productName: value(body.productName) || value(body.productType),
    productCode: value(body.productCode),
    category: value(body.category),
    quantity: value(body.quantity),
    pageUrl: value(body.pageUrl).slice(0, 1000),
    formName: value(body.formName) || value(body.source) || "Website form",
    requirements: [requirement, ...details].filter(Boolean).join("\n"),
  };
};

export async function POST(request) {
  if (!process.env.CRM_API_URL || !process.env.CRM_API_KEY) {
    console.error("crm-lead: CRM_API_URL/CRM_API_KEY not configured; lead NOT forwarded");
    return NextResponse.json({ success: false, message: "CRM not configured" }, { status: 500 });
  }
  if (!new URL(process.env.CRM_API_URL).pathname.endsWith("/api/printkee/capture-lead")) {
    console.error("crm-lead: CRM_API_URL must point to /api/printkee/capture-lead; lead NOT forwarded");
    return NextResponse.json({ success: false, message: "CRM not configured" }, { status: 500 });
  }

  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ success: false, message: "Invalid request" }, { status: 400 });
  }
  const lead = normalizeLead(body);
  if (!lead.phone && !lead.email) {
    return NextResponse.json({ success: false, message: "A phone number or email is required" }, { status: 400 });
  }

  // One retry on a network error, 429 or 5xx.
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const res = await fetch(process.env.CRM_API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-api-key": process.env.CRM_API_KEY },
        body: JSON.stringify({ ...lead, submittedAt: new Date().toISOString() }),
        signal: AbortSignal.timeout(10000),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        console.log("crm-lead: accepted by CRM", { status: res.status, duplicate: !!data.duplicate, form: lead.formName });
        return NextResponse.json(data, { status: res.status });
      }
      console.error("crm-lead: CRM rejected lead", { attempt, status: res.status, error: data?.error });
      if (attempt === 2 || (res.status !== 429 && res.status < 500)) return NextResponse.json(data, { status: res.status });
    } catch (err) {
      console.error("crm-lead: request to CRM failed", { attempt, error: err?.name });
      if (attempt === 2) return NextResponse.json({ success: false, message: "CRM request failed" }, { status: 502 });
    }
    await new Promise((r) => setTimeout(r, 750));
  }
}
