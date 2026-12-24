# ContentOS

**A team of AI agents that turns a professional profile into a content plan and scored drafts for LinkedIn and X.**

It is for professionals who want to post about their own work regularly, without starting from a blank page.

## What you get

- **Themes that fit you:** the agents read your role, industry and goals, then suggest what to post about.
- **Topic ideas on a calendar:** plan up to three weeks ahead.
- **Two drafts from one topic:** one for LinkedIn, one for X.
- **Your tone:** choose a tone and style, list words to avoid, and add samples of your own writing.
- **A score you can act on:** each draft is checked for its opening, length and structure, with tips to improve it. The score checks the writing. It does not predict reach.

You review and edit every draft yourself.

## How it works

1. You describe your work and goals.
2. The agents suggest your profile type and your themes.
3. You pick topics from the calendar.
4. The app writes the drafts and scores them.
5. You edit, then set a date.

The full agent chain, from profile to scored draft, also runs as one API call. Start with [`orchestrator.ts`](web/lib/agents/orchestrator.ts).

## Built with

Next.js, TypeScript, Supabase (Postgres) and the Claude API.

## Run it on your computer

You need Node.js 22, a Supabase project and a Claude API key.

    git clone https://github.com/santosha86/contentos-portfolio.git
    cd contentos-portfolio/web
    npm install
    cp .env.example .env.local
    npm run dev

Before you start the app:

1. In Supabase, run the files in `web/supabase/migrations` in number order.
2. In `.env.local`, fill in the Supabase values.
3. Add your Claude key twice, as `CLAUDE_API_KEY` and as `ANTHROPIC_API_KEY`.

Then open `http://localhost:3000`.

## Status

This is a public copy from April 2026, and there is no live demo right now. Three things to know:

- **AI model:** the code still names a Claude model that has since been retired (`claude-sonnet-4-20250514`). Replace it with a current model before you generate anything.
- **Posting:** setting a date plans the post inside the app. Sending it out through Typefully works only for the owner's account.
- **Analytics:** the analytics page shows sample numbers.

## Look inside

- [How the agents work together](web/lib/agents/orchestrator.ts)
- [How a draft is scored](web/lib/agents/hook-scorer.ts)
- [The tests](web/__tests__)

## Author

Built by Santosh Achanta, AI & Data Platform Architect, with Claude Code. [MIT License](LICENSE).
