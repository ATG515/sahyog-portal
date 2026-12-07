# Sahyog Portal

Frontend prototype of the Sahyog Portal for the Students’ Welfare Board, IIT Guwahati: the inter-hostel problem-solving competition of the General Championship.

## Design references

- **Figma design:** https://www.figma.com/design/SnVs6JQWqpgqe9gtiaQju2/Sahyog-Portal
- **FigJam research board:** https://www.figma.com/board/XHFa3RQTlX14MDvkHoeUNY/Sahyog-Portal-Research

## Trying the prototype

All data is mock data kept in your browser (localStorage), so every visitor has their own copy and nothing is shared.

| Role | Username | Password |
| --- | --- | --- |
| Hostel | `hws.kameng` | anything |
| Judge | `meera.saikia@iitg.ac.in` | anything |
| Club | `ssc` | anything |
| Convener | `convener` | anything |

The **Demo** button at the bottom right moves the season clock (registration, judging, results), lists the accounts, links the design files and resets the demo data.

## Running locally

```bash
npm install
npm run dev
```

Then open http://localhost:3000.

## Stack

Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4 and TanStack Query.

The data layer is typed (`src/lib/api/contract.ts`). `src/lib/api/mock` implements it in the browser, and `src/lib/api/http.ts` is the same contract over HTTP. Set `NEXT_PUBLIC_API_MODE=http` and `NEXT_PUBLIC_API_URL` to point the app at a real backend.
