# Veckokassen

Matplanerare för familjen: gör veckans val, välj recept och få en delad inköpslista med uppskattat pris.

- Bygga: börja i [docs/PROMPTS.md](docs/PROMPTS.md)
- Konton och nycklar: [docs/SETUP.md](docs/SETUP.md)
- Plan att klicka i: ladda ner och öppna `docs/plan/plan.html`
- Utseende: [docs/design/DESIGN.md](docs/design/DESIGN.md)

## Köra lokalt

```
npm ci
npm run lint && npm run typecheck && npm test
npm run test:db            # kräver Docker, startar en lokal Supabase
npm run test:e2e           # samma sak
npm run dev                # kräver npm run db:start och filen nedan
```

`apps/web/.env.local` talar om vilken Supabase appen använder. `npx supabase status` visar värdena för den lokala:

```
VITE_SUPABASE_URL=http://127.0.0.1:54321
VITE_SUPABASE_KEY=<Publishable key>
```
