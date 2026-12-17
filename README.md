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

## AI tutor

Every lesson and hands-on lab has an "Ask the tutor" button. The tutor answers from that class's lesson text (`src/lib/tutor/prompt.ts`) on free models (`src/lib/tutor/providers.ts`): Groq first, then Gemini, falling through to the next model when one is out of free quota.

- Switch it on by adding `GROQ_API_KEY` (free at console.groq.com) and/or `GEMINI_API_KEY` in the Vercel project's environment variables, then redeploy. With no key, the button stays hidden.
- In labs it gives hints only. It never receives the lab answer banks (`src/lib/labs/content.ts`), so it can't reveal them.
- Each learner gets `TUTOR_DAILY_LIMIT` questions a day (default 40), counted in the `tutor_usage` table, which is created automatically.
