// Client helper for public enquiry / lead capture (POST /api/enquiries)

export interface CreateEnquiryInput {
  name: string;
  email?: string;
  phone?: string;
  message: string;
  source?: "website" | "whatsapp" | "referral";
}

export async function submitEnquiry(input: CreateEnquiryInput): Promise<void> {
  const res = await fetch("/api/enquiries", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ source: "website", ...input }),
  });

  const body = (await res.json().catch(() => null)) as {
    success?: boolean;
    error?: string;
  } | null;

  if (!res.ok || !body?.success) {
    throw new Error(body?.error || "Failed to submit your enquiry. Please try again.");
  }
}
