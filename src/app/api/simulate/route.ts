import { NextRequest, NextResponse } from "next/server";
import { getGeminiClient, buildSimulationPrompt } from "@/lib/gemini";
import { SimulationResultSchema } from "@/types/simulation";
import type { SimulateResponse } from "@/types/simulation";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { prompt } = body;

    if (!prompt || typeof prompt !== "string" || prompt.trim().length === 0) {
      return NextResponse.json<SimulateResponse>(
        { success: false, error: "Please provide an alternate history question." },
        { status: 400 }
      );
    }

    // Build the prompt and call Gemini
    const genAI = getGeminiClient();
    const model = genAI.getGenerativeModel({
      model: "gemini-2.5-flash",
      generationConfig: {
        maxOutputTokens: 16384,
        responseMimeType: "application/json",
      },
    });

    const systemPrompt = buildSimulationPrompt(prompt.trim());

    // Retry loop — Gemini can occasionally truncate large JSON or have transient network issues
    const MAX_ATTEMPTS = 3;
    for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
      let result;
      try {
        result = await model.generateContent({
          contents: [{ role: "user", parts: [{ text: systemPrompt }] }],
        });
      } catch (fetchError) {
        const msg = fetchError instanceof Error ? fetchError.message : String(fetchError);
        console.warn(`Gemini fetch failed on attempt ${attempt}/${MAX_ATTEMPTS}: ${msg}`);
        if (attempt < MAX_ATTEMPTS) continue;
        return NextResponse.json<SimulateResponse>(
          { success: false, error: "Could not reach the AI service. Please try again in a moment." },
          { status: 502 }
        );
      }
      const response = result.response;
      const text = response.text();

      // Extract JSON from the response (strip code fences if present)
      let jsonString = text.trim();
      const fenceMatch = jsonString.match(/```(?:json)?\s*([\s\S]*?)```/);
      if (fenceMatch) {
        jsonString = fenceMatch[1].trim();
      }

      // Parse JSON
      let parsed: unknown;
      try {
        parsed = JSON.parse(jsonString);
      } catch {
        // Check if response looks truncated (doesn't end with })
        const looksComplete = jsonString.trimEnd().endsWith("}");
        if (!looksComplete && attempt < MAX_ATTEMPTS) {
          console.warn(
            `Gemini response truncated on attempt ${attempt}, retrying… (${jsonString.length} chars)`
          );
          continue;
        }
        console.error(
          "Gemini returned invalid JSON:",
          jsonString.substring(0, 500)
        );
        return NextResponse.json<SimulateResponse>(
          {
            success: false,
            error:
              "The AI returned a malformed response. Please try again.",
          },
          { status: 502 }
        );
      }

      // Validate with Zod (preprocess handles string→boolean coercion)
      const validation = SimulationResultSchema.safeParse(parsed);
      if (!validation.success) {
        if (attempt < MAX_ATTEMPTS) {
          if (process.env.NODE_ENV === "development") {
            console.warn(
              `Zod validation failed on attempt ${attempt}, retrying… Issues:`,
              validation.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ")
            );
          }
          continue;
        }
        console.error(
          "Zod validation failed:",
          validation.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`)
        );
        return NextResponse.json<SimulateResponse>(
          {
            success: false,
            error:
              "The AI response did not match the expected format. Please try again.",
          },
          { status: 502 }
        );
      }

      const data = validation.data;

      // Post-parse: guarantee exactly one hero scene
      const hasHero = data.scenes.some((s) => s.isHeroScene);
      if (!hasHero && data.scenes.length > 0) {
        data.scenes[0].isHeroScene = true;
      }

      return NextResponse.json<SimulateResponse>({
        success: true,
        data,
      });
    }

    // Should not reach here, but just in case
    return NextResponse.json<SimulateResponse>(
      { success: false, error: "Failed to generate a valid response after retries." },
      { status: 502 }
    );
  } catch (error) {
    console.error("Simulation API error:", error);
    const message =
      error instanceof Error ? error.message : "An unexpected error occurred.";
    return NextResponse.json<SimulateResponse>(
      { success: false, error: message },
      { status: 500 }
    );
  }
}
