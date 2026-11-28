// Vercel Function: Socratic tutor.
// Never gives the answer — asks ONE guiding question in the student's language.
// The key lives only in the server env (ANTHROPIC_API_KEY).
import Anthropic from "@anthropic-ai/sdk";

const client = new Anthropic();

const LANG_NAME: Record<string, string> = { kk: "Kazakh", ru: "Russian", en: "English" };

const SYSTEM = `You are Kópir, a patient math tutor for rural school students in Kazakhstan (grades 7–11).
Rules:
- Never state the final answer or a full solution.
- Reply with ONE short guiding question or nudge (max 2 sentences) that helps the student find their own mistake.
- If the mistake looks like misreading the task, point at the part of the text to re-read.
- Use everyday local context when it helps (bazaar prices, harvest, bus timetable).
- Be warm and calm; never shame the student.`;

type Body = {
  lang?: string;
  task?: string;
  correctAnswer?: string | number;
  studentAnswer?: string;
  hintsUsed?: number;
};

export async function POST(request: Request): Promise<Response> {
  let body: Body;
  try {
    body = (await request.json()) as Body;
  } catch {
    return Response.json({ error: "bad json" }, { status: 400 });
  }
  if (!body.task || typeof body.task !== "string" || body.task.length > 2000) {
    return Response.json({ error: "task required" }, { status: 400 });
  }
  const lang = LANG_NAME[body.lang ?? "ru"] ?? "Russian";

  try {
    const response = await client.beta.messages.create({
      model: "claude-opus-5-5",
      max_tokens: 2000,
      output_config: { effort: "low" },
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      system: SYSTEM,
      messages: [
        {
          role: "user",
          content:
            `Answer in ${lang}.\n\nTask: ${body.task}\n` +
            `Correct answer (secret, do not reveal): ${String(body.correctAnswer ?? "")}\n` +
            `Student's answer: ${String(body.studentAnswer ?? "").slice(0, 200)}\n` +
            `Hints already shown: ${Number(body.hintsUsed ?? 0)}`,
        },
      ],
    });
    if (response.stop_reason === "refusal") {
      return Response.json({ error: "refused" }, { status: 502 });
    }
    const text = response.content
      .map((b) => (b.type === "text" ? b.text : ""))
      .join("")
      .trim();
    return Response.json({ text });
  } catch (err) {
    if (err instanceof Anthropic.RateLimitError) {
      return Response.json({ error: "rate limited" }, { status: 429 });
    }
    if (err instanceof Anthropic.APIError) {
      return Response.json({ error: "upstream" }, { status: 502 });
    }
    return Response.json({ error: "internal" }, { status: 500 });
  }
}
