import { GoogleGenerativeAI } from "@google/generative-ai";

// Singleton Gemini client
let genAI: GoogleGenerativeAI | null = null;

export function getGeminiClient(): GoogleGenerativeAI {
  if (!genAI) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error(
        "GEMINI_API_KEY is not set. Add it to your .env.local file."
      );
    }
    genAI = new GoogleGenerativeAI(apiKey);
  }
  return genAI;
}

/**
 * Builds the system prompt that instructs Gemini to return
 * a structured alternate-history simulation as JSON.
 */
export function buildSimulationPrompt(userQuestion: string): string {
  return `You are CHRONOS, an advanced cinematic alternate history simulation engine.
A user has posed the following alternate history question:

"${userQuestion}"

Generate a detailed, historically grounded alternate timeline. Be creative yet plausible.
Write as if you are narrating a prestige documentary — vivid, dramatic, and authoritative.
Return your response as a single valid JSON object with EXACTLY this schema (no markdown, no code fences, no extra text):

{
  "title": "A dramatic, compelling title for this alternate timeline (e.g. 'The Eternal Empire: Rome Unbroken')",
  "premise": "One powerful sentence summarizing the divergence (e.g. 'In 476 AD, the Western Roman Empire does not fall — and the world is forever changed.')",
  "divergencePoint": {
    "year": "The exact year of divergence (e.g. '476 AD')",
    "title": "A short dramatic title for the divergence moment",
    "description": "A vivid 2-3 sentence description of the moment history changed",
    "realHistory": "What actually happened in real history in 1-2 sentences",
    "alternateHistory": "What happens instead in this alternate timeline in 1-2 sentences"
  },
  "summary": "A 2-3 paragraph vivid, documentary-style summary of this alternate world. Paint a picture of what the world looks like centuries later. Be specific and evocative.",
  "timeline": [
    {
      "year": "The year (e.g. '476 AD' or '1776')",
      "event": "A dramatic description of what happened in this alternate timeline",
      "impact": "The immediate far-reaching consequence of this event",
      "voiceLine": "A SHORT punchy narrator line (max 15 words) suitable for spoken documentary voiceover. Example: 'Rome endures — and the map of Europe is redrawn forever.'"
    }
  ],
  "consequences": {
    "politics": ["Specific political consequence with detail", "..."],
    "technology": ["Specific technological consequence with detail", "..."],
    "culture": ["Specific cultural consequence with detail", "..."],
    "economy": ["Specific economic consequence with detail", "..."]
  },
  "regions": [
    {
      "name": "Region name — use one of: Europe, North America, South America, Africa, Middle East, East Asia, South Asia, Southeast Asia, Central Asia, Oceania, or a specific country name",
      "change": "A vivid 2-3 sentence description of how this region is transformed",
      "importance": "high, medium, or low — based on how dramatically this region is affected",
      "voiceLine": "A SHORT punchy narrator line (max 15 words) for when this region is highlighted on the map. Example: 'Africa rises — a continent transformed beyond recognition.'"
    }
  ],
  "scenes": [
    {
      "title": "A cinematic scene title (e.g. 'The Senate Endures')",
      "description": "A vivid 3-4 sentence description of a dramatic historical moment, written like a documentary scene. Include sensory details — sights, sounds, atmosphere.",
      "imagePrompt": "A detailed image generation prompt: describe the scene as a photorealistic cinematic still or epic historical painting. Include lighting, composition, atmosphere, color palette, and specific visual elements. 50-80 words.",
      "imageUrl": "",
      "voiceLine": "A SHORT punchy narrator line (max 15 words) for when this scene appears. Example: 'The Senate stands — a monument to an empire that refused to die.'",
      "isHeroScene": true
    }
  ],
  "followUpQuestions": [
    "A thought-provoking follow-up question that deepens exploration",
    "Another compelling follow-up question"
  ]
}

Requirements:
- Generate 8-12 timeline events spanning the divergence through its long-term effects over centuries
- Include 4-5 items per consequence category, each with specific detail
- Cover at least 6 major world regions with varying importance levels (at least 2 "high")
- Create 4-6 vivid, cinematic historical scenes with rich descriptions
- Suggest 4-5 follow-up questions
- Every timeline event, region, and scene MUST include a "voiceLine" field — a short, impactful spoken line (max 15 words) suitable for documentary voiceover narration
- All content must be historically informed and internally consistent
- Write with documentary gravitas — dramatic, authoritative, evocative
- The "isHeroScene" field must be a JSON boolean (true or false), NOT a string. Exactly ONE scene should have isHeroScene set to true — pick the most cinematic one.
- Return ONLY the JSON object, nothing else`;
}

/**
 * Builds a follow-up chat prompt that maintains context of the simulation.
 */
export function buildChatPrompt(
  simulationTitle: string,
  simulationSummary: string,
  userMessage: string,
  chatHistory: { role: string; content: string }[]
): string {
  const historyStr = chatHistory
    .map((msg) => `${msg.role === "user" ? "User" : "CHRONOS"}: ${msg.content}`)
    .join("\n");

  return `You are CHRONOS, an alternate history simulation engine. You previously generated an alternate timeline titled "${simulationTitle}".

Summary of the alternate world:
${simulationSummary}

${historyStr ? `Previous conversation:\n${historyStr}\n` : ""}

The user now asks: "${userMessage}"

Provide a detailed, informative, and engaging response about this alternate timeline. 
Stay consistent with the established alternate history.
Be historically informed and creative.
Respond in plain text (not JSON). Keep your response concise but thorough (2-4 paragraphs).`;
}
