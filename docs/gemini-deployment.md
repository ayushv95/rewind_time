# Gemini on Vercel

Local `.env.local` is ignored by Git and is not deployed. Configure the Vercel project serving `rewind-time.vercel.app` under **Settings → Environment Variables**:

| Name | Value | Scope |
| --- | --- | --- |
| `GEMINI_API_KEY` | Your Gemini API key, entered as a secret | Production (and Preview if used) |
| `GEMINI_MODEL` | `gemini-3.5-flash-lite`, or an enabled model ID for your key | Production / Preview |
| `GUEST_SESSION_SECRET` | Optional separate random server secret for guest chat tickets | Production / Preview |

Never prefix these with `NEXT_PUBLIC_`. The app defaults the model if it is omitted, and accepts `GOOGLE_API_KEY` as an alternative key name. Missing keys cannot be fixed by committing code. Existing deployments keep their original variables: redeploy the latest code after saving the variables.

Guest chat is enabled after a successful Gemini review, tied to those source records with a server-authenticated cookie, and expires after 24 hours. It uses the Gemini key as its server secret if `GUEST_SESSION_SECRET` is omitted; rotating that key expires existing guest chats. Guest allowance is per browser, not verified per person. Configure deployment-level abuse protection and provider quotas for public traffic; guest cookies are not a distributed rate limiter.

Chat interprets the question into a bounded text/date filter, calculates matching records and distinct recorded dates across the full uploaded year, then asks Gemini to explain the result. Text matches do not prove attendance or completed activities. Narrative excerpts remain bounded; this is not a guarantee that every possible question is answerable.

Validation: run `npm run validate:gemini` locally for synthetic analysis and follow-up chat. On the deployed app, upload a small synthetic file, finish the free review, then ask about its recorded dates. Check Vercel Function logs for provider errors without logging credentials or personal records.

Reference: https://vercel.com/docs/environment-variables
