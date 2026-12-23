# Veckokassen

Matplanerare för familjen: gör veckans val, välj recept och få en delad inköpslista med uppskattat pris.

- Bygga: börja i [docs/PROMPTS.md](docs/PROMPTS.md)
- Konton och nycklar: [docs/SETUP.md](docs/SETUP.md)
- Plan att klicka i: ladda ner och öppna `docs/plan/plan.html`
- Utseende: [docs/design/DESIGN.md](docs/design/DESIGN.md)

## Köra lokalt

```
npm ci
npm run dev                # lägg till -- --host för att öppna från mobilen på samma wifi
npm run lint && npm run typecheck && npm test && npm run test:e2e
npm run test:db            # kräver Docker, startar en lokal Supabase
```
