import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";

const MODEL = "google/gemini-2.0-flash-lite-001";
const OPENROUTER_BASE_URL = "https://openrouter.ai/api/v1";
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB
const SUPPORTED_TYPES: Record<string, string> = {
  "image/jpeg": "image/jpeg",
  "image/jpg": "image/jpeg",
  "image/png": "image/png",
  "image/gif": "image/gif",
  "image/webp": "image/webp",
};

export async function POST(req: NextRequest) {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "OPENROUTER_API_KEY is not configured on the server." },
      { status: 500 }
    );
  }

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json({ error: "Invalid form data." }, { status: 400 });
  }

  const file = formData.get("image") as File | null;
  const prompt =
    (formData.get("prompt") as string | null) ||
    "Describe this image in detail.";

  if (!file) {
    return NextResponse.json({ error: "No image file provided." }, { status: 400 });
  }

  const mediaType = SUPPORTED_TYPES[file.type];
  if (!mediaType) {
    return NextResponse.json(
      {
        error: `Unsupported file type: ${file.type}. Supported: JPEG, PNG, GIF, WEBP.`,
      },
      { status: 400 }
    );
  }

  if (file.size > MAX_FILE_SIZE) {
    return NextResponse.json(
      { error: "File too large. Maximum size is 5 MB." },
      { status: 400 }
    );
  }

  const arrayBuffer = await file.arrayBuffer();
  const base64 = Buffer.from(arrayBuffer).toString("base64");
  const dataUrl = `data:${mediaType};base64,${base64}`;

  const client = new OpenAI({
    baseURL: OPENROUTER_BASE_URL,
    apiKey,
  });

  try {
    const completion = await client.chat.completions.create({
      model: MODEL,
      max_tokens: 1024,
      messages: [
        {
          role: "user",
          content: [
            {
              type: "image_url",
              image_url: { url: dataUrl },
            },
            {
              type: "text",
              text: prompt,
            },
          ],
        },
      ],
    });

    const description = completion.choices[0].message.content ?? "";

    return NextResponse.json({
      description,
      model: MODEL,
      timestamp: new Date().toISOString(),
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Unknown error";
    console.error("OpenRouter API error:", message);
    return NextResponse.json(
      { error: `OpenRouter API error: ${message}` },
      { status: 500 }
    );
  }
}
