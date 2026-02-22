import { AzureOpenAI } from "openai";
import { NextRequest, NextResponse } from "next/server";
import { REVIEW_SYSTEM_PROMPT, buildUserMessage } from "@/lib/review-prompt";
import type { SpecReview } from "@/lib/types";

const client = new AzureOpenAI({
  apiKey: process.env.AZURE_OPENAI_API_KEY,
  endpoint: process.env.AZURE_OPENAI_ENDPOINT,
  apiVersion: process.env.AZURE_OPENAI_API_VERSION,
  deployment: process.env.AZURE_OPENAI_DEPLOYMENT,
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { spec } = body as { spec: string };

    if (!spec || typeof spec !== "string") {
      return NextResponse.json({ error: "Missing spec content" }, { status: 400 });
    }
    if (spec.trim().length < 100) {
      return NextResponse.json(
        { error: "Spec is too short. Please provide at least a few paragraphs for a meaningful review." },
        { status: 400 }
      );
    }
    if (spec.length > 80000) {
      return NextResponse.json(
        { error: "Spec is too long. Please trim to under 80,000 characters." },
        { status: 400 }
      );
    }

    const response = await client.chat.completions.create({
      model: process.env.AZURE_OPENAI_DEPLOYMENT!,
      messages: [
        { role: "system", content: REVIEW_SYSTEM_PROMPT },
        { role: "user", content: buildUserMessage(spec) },
      ],
      max_tokens: 8000,
      temperature: 0.3,
    });

    const rawText = response.choices[0].message.content || "";

    // Strip any accidental markdown fences
    const cleaned = rawText
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/\s*```$/i, "")
      .trim();

    let review: SpecReview;
    try {
      review = JSON.parse(cleaned) as SpecReview;
    } catch {
      console.error("Failed to parse review JSON:", cleaned.slice(0, 500));
      return NextResponse.json(
        { error: "Failed to parse review output. Please try again." },
        { status: 500 }
      );
    }

    return NextResponse.json({ review });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unexpected error occurred";
    console.error("Review API error:", message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
