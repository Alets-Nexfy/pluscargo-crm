import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  const webhookUrl = process.env.N8N_WEBHOOK_CSV;
  if (!webhookUrl) {
    return NextResponse.json(
      { error: "N8N_WEBHOOK_CSV not configured" },
      { status: 500 }
    );
  }

  const formData = await request.formData();
  const file = formData.get("file");

  if (!file || !(file instanceof File)) {
    return NextResponse.json(
      { error: "No CSV file provided" },
      { status: 400 }
    );
  }

  const webhookFormData = new FormData();
  webhookFormData.append("file", file);

  const response = await fetch(webhookUrl, {
    method: "POST",
    body: webhookFormData,
  });

  if (!response.ok) {
    return NextResponse.json(
      { error: "Failed to process CSV" },
      { status: 502 }
    );
  }

  return NextResponse.json({ success: true });
}
