This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## Chatbot ("Ask my assistant")

A floating chat on every page answers visitors' questions about Vishnu from the site's own content (`src/content.ts` and `content/blog/*.md`), and can pass a visitor's message on. It saves conversations and messages to Supabase.

- UI: `src/components/chat-widget.tsx` (mounted in `src/app/layout.tsx`)
- API: `src/app/api/chat/route.ts`: AI SDK + Google Gemini free tier (`gemini-flash-lite-latest`); falls back to Vercel AI Gateway if no Gemini key is set
- What the bot knows: `src/lib/chat-knowledge.ts`
- Database: `supabase/migrations/0001_chat.sql` (tables `chat_conversations`, `chat_messages`, `chat_leads`)

Setup:
1. Create a free project at supabase.com (no card needed) and set `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` (or `SUPABASE_SECRET_KEY`) in Vercel.
2. Run `supabase/migrations/0001_chat.sql` in the Supabase SQL editor.
3. Get a free Gemini API key (no card) at https://aistudio.google.com/apikey and add it to Vercel as `GOOGLE_GENERATIVE_AI_API_KEY`. Optional: `CHAT_MODEL` to pick another model.
4. Locally: `vercel env pull` then `npm run dev`.

Read what visitors asked in Supabase → Table Editor → `chat_messages`; messages left for you are in `chat_leads`. If Supabase isn't configured, the chat still works but nothing is saved.
