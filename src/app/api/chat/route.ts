import { NextRequest, NextResponse } from "next/server";
import { getGeminiClient, buildChatPrompt } from "@/lib/gemini";
import type { ChatResponse, ChatRequest } from "@/types/simulation";

export async function POST(request: NextRequest) {
  try {
    const body: ChatRequest = await request.json();
    const { message, context, history } = body;

    if (!message || typeof message !== "string" || message.trim().length === 0) {
      return NextResponse.json<ChatResponse>(
        { success: false, error: "Please provide a message." },
        { status: 400 }
      );
    }

    if (!context || !context.title) {
      return NextResponse.json<ChatResponse>(
        { success: false, error: "Missing simulation context." },
        { status: 400 }
      );
    }

    const genAI = getGeminiClient();
    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

    const chatPrompt = buildChatPrompt(
      context.title,
      context.summary,
      message.trim(),
      history || []
    );

    const result = await model.generateContent(chatPrompt);
    const reply = result.response.text();

    return NextResponse.json<ChatResponse>({
      success: true,
      reply,
    });
  } catch (error) {
    console.error("Chat API error:", error);
    const errorMessage =
      error instanceof Error ? error.message : "An unexpected error occurred.";
    return NextResponse.json<ChatResponse>(
      { success: false, error: errorMessage },
      { status: 500 }
    );
  }
}
