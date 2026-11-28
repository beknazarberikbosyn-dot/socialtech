// Vercel Function: receives answers queued offline on the student's device.
// MVP stub — validates and acknowledges. Next step: write to Supabase/Firebase
// so the teacher panel shows real class data instead of the mock class.

type Answer = { id: string; taskId: string; topicId: string; correct: boolean; at: string };

export async function POST(request: Request): Promise<Response> {
  let body: { school?: string; answers?: Answer[] };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "bad json" }, { status: 400 });
  }
  const answers = Array.isArray(body.answers) ? body.answers.slice(0, 500) : [];
  return Response.json({ ok: true, received: answers.length });
}
