import { expect, test } from "vitest";
import type { Access } from "../_shared/access.ts";
import { askReceptApi, type Database } from "./ask-receptapi.ts";

const key = "hemlig-nyckel";
/** With "lax-0" there is salmon in it. */
const rowsOf = (slug: string) => ["2 dl ris", "1 st gul lök", ...(slug.startsWith("vegetariskt") ? [] : [`400 g ${slug.split("-")[0]}`])];
/** Made up. */
const whole = (slug: string, rows = rowsOf(slug)) => ({
  slug, title: `Rätt ${slug}`, total_minutes: 30, servings: 4, tags: [], allergens: ["mjolk"], source: { url: `https://www.exempel.se/${slug}` },
  ingredients: rows.map((raw_text, index) => ({ position: index, raw_text })),
});
type AnswerTo = (url: URL, call: number) => Response;
const slugOf = ({ pathname }: URL) => /\/recipes\/(.+)$/.exec(decodeURIComponent(pathname))?.[1];
/** Every search finds ten: "lax-0", "lax-1" and so on. */
const found = (url: URL) => Response.json({ data: Array.from({ length: 10 }, (_, index) => whole(`${[...url.searchParams.values()][1]}-${index}`)) });
const answering = (rows?: string[]): AnswerTo => (url) => {
  const slug = slugOf(url);
  return slug ? Response.json({ data: whole(slug, rows) }) : found(url);
};

interface Run {
  access?: Access;
  isKeyMissing?: boolean;
  body?: unknown;
  claim?: Awaited<ReturnType<Database["claim"]>>;
  known?: readonly string[];
  /** Slugs of recipes that the household has from a link. */
  fromLinks?: readonly string[];
  answerTo?: AnswerTo;
  chance?: number;
}

/** steps has everything that was done, in order. */
async function run({ answerTo = answering(), access = "member", isKeyMissing = false, claim = "free", known = [], fromLinks = [], chance = 0, body = { types: ["fisk", "kyckling"], count: 4 } }: Run = {}) {
  const steps: string[] = [];
  const saved: Parameters<Database["save"]>[0][] = [];
  let calls = 0;
  const response = await askReceptApi(new Request("https://projekt.example", { method: "POST", body: JSON.stringify(body) }), {
    accessOf: async () => access,
    key: isKeyMissing ? undefined : key,
    fetch: async (request) => {
      const url = new URL(request.url);
      steps.push(slugOf(url) ?? "search");
      return answerTo(url, (calls += 1));
    },
    pause: async () => void steps.push("pause"),
    // With 0 the usual ware, and the first recipe that is left.
    random: () => chance,
    databaseFor: () => ({
      claim: async (wanted) => (steps.push(`claim ${wanted}`), claim),
      release: async ({ refusedStatus, isUsedUp }) => void steps.push(refusedStatus ? `refused ${refusedStatus}` : isUsedUp ? "used up" : "release"),
      knownSlugs: async () => known,
      save: async (recipe) => (saved.push(recipe), !fromLinks.includes(recipe.slug)),
    }),
  });
  return { response, steps, saved, made: steps.filter((step) => step !== "pause") };
}
const answerOf = async (options: Run) => {
  const { response, ...others } = await run(options);
  return { answer: await response.json(), ...others };
};

test.each([["signed-out", 401], ["no-household", 403]] as const)("BR-11-A den som är %s får svar %i och inget görs", async (access, status) => {
  const { response, steps } = await run({ access });
  expect(response.status).toBe(status);
  expect(steps).toEqual([]);
});

test.each([[null], [{}], [{ types: [] }], [{ types: "fisk" }], [{ types: ["annat"] }], [{ types: ["fisk", "vego", "kyckling", "nöt"] }], [{ types: ["fisk"], count: 0 }], [{ types: ["fisk"], count: 13 }], [{ types: ["fisk"], count: "4" }], [{ types: [], wares: [] }], [{ types: ["fisk"], wares: "purjo" }], [{ types: ["fisk"], wares: ["purjo", "grädde", "dill"] }], [{ types: ["fisk"], wares: ["Anna Andersson"] }], [{ types: ["fisk"], wares: ["purjo 070-1234567"] }], [{ types: ["fisk"], wares: ["2 dl grädde"] }], [{ types: ["fisk"], wares: ["grädde", "grädde"] }]])("BR-11-A, SYN-6-F frågan %j går inte att använda", async (body) => {
  const { response, steps } = await run({ body });
  expect(response.status).toBe(400);
  expect(steps).toEqual([]);
});

test("BR-11-A utan nyckel görs inget anrop", async () => {
  expect(await answerOf({ isKeyMissing: true })).toMatchObject({ answer: { problem: "noKey" }, steps: [] });
});

test.each(["off", "refused", "busy", "usedUp"] as const)("BR-11-A säger databasen %s görs inget anrop", async (claim) => {
  expect(await answerOf({ claim })).toMatchObject({ answer: { problem: claim }, steps: ["claim 15"] });
});

test("BR-11-A ett anrop i taget med paus, turvis från varje mattyp, tills så många som appen bad om går att föreslå", async () => {
  const { answer, steps, saved } = await answerOf({});
  expect(answer).toEqual({});
  expect(steps).toEqual(["claim 15", ...["search", "search", "lax-0", "kyckling-0", "lax-1", "kyckling-1"].flatMap((step) => ["pause", step]), "release"]);
  expect(saved).toHaveLength(4);
});

test("BR-11-A säger appen inte hur många hämtas en hel vecka och recept att byta till, inom 15 anrop", async () => {
  const { made, saved } = await answerOf({ body: { types: ["fisk", "vego", "kyckling"] } });
  expect(saved).toHaveLength(12);
  expect(made).toHaveLength(1 + 15 + 1);
});

test("BR-11-D raderna sparas precis som de kom, med tolkningen bredvid, BR-11-C och med källan", async () => {
  const { saved } = await answerOf({ answerTo: answering(["2\u00a0dl ris", "en näve något – gott"]) });
  expect(saved[0]).toEqual({
    slug: "lax-0", title: "Rätt lax-0", source_url: "https://www.exempel.se/lax-0", minutes: 30, servings: 4, allergens: ["mjölk"],
    ingredients: [{ original: "2\u00a0dl ris", status: "clear", item: "ris", amount: 2, unit: "dl" }, { original: "en näve något – gott", status: "unsure" }],
  });
});

test("BR-11-D recept med osäkra rader räknas inte, men efter 15 anrop är det slut", async () => {
  const { answer, made, saved } = await answerOf({ answerTo: answering(["obegripligt 5 x"]) });
  expect(answer).toEqual({ problem: "nothing" });
  expect(made).toHaveLength(1 + 15 + 1);
  expect(saved).toHaveLength(13);
});

test("BR-11-A går inget recept att läsa säger svaret det, i stället för att vara tyst", async () => {
  const { answer, saved, made } = await answerOf({ answerTo: (url) => (slugOf(url) ? Response.json({ data: {} }) : found(url)) });
  expect(answer).toEqual({ problem: "nothing" });
  expect(saved).toEqual([]);
  expect(made.at(-1)).toBe("release");
});

test("BR-11-A det som hushållet redan har hämtas inte igen, inte heller ett recept som två sökningar gav", async () => {
  const same: AnswerTo = (url) => (slugOf(url) ? answering()(url, 0) : Response.json({ data: [whole("a"), whole("b"), whole("c")] }));
  expect((await answerOf({ known: ["a"], answerTo: same })).made).toEqual(["claim 15", "search", "search", "b", "c", "release"]);
});

test("BR-11-A ett recept som hushållet redan har från en länk räknas inte som nytt", async () => {
  const { saved } = await answerOf({ fromLinks: ["lax-0"] });
  expect(saved.map(({ slug }) => slug)).toEqual(["lax-0", "kyckling-0", "lax-1", "kyckling-1", "lax-2"]);
});

test("BR-11-A ett recept som är borttaget eller inte går att läsa hoppas över", async () => {
  const { answer, saved } = await answerOf({ answerTo: (url, call) => (call === 3 ? new Response(null, { status: 410 }) : call === 4 ? Response.json({ data: {} }) : answering()(url, call)) });
  expect(answer).toEqual({});
  expect(saved.map(({ slug }) => slug)).toEqual(["lax-1", "kyckling-1", "lax-2", "kyckling-2"]);
});

test.each([
  ["nekas vi", () => new Response(null, { status: 429 }), "refused", "refused 429"],
  ["är dagens gräns nådd", () => new Response(null, { status: 429, headers: { "x-ratelimit-remaining": "0" } }), "usedUp", "used up"],
  ["svarar inte ReceptAPI", () => new Response(null, { status: 503 }), "failed", "release"],
  ["bryts nätet", () => { throw new TypeError(key); }, "failed", "release"],
] as const)("BR-11-A %s görs inget nytt försök, och det som hann hämtas är sparat", async (_, stop, problem, last) => {
  const { answer, steps, saved } = await answerOf({ answerTo: (url, call) => (call === 4 ? stop() : answering()(url, call)) });
  // The key is never in the answer.
  expect(answer).toEqual({ problem });
  expect(steps.slice(-2)).toEqual(["kyckling-0", last]);
  expect(saved).toHaveLength(1);
});

const fish = (count: number) => ({ chance: 0.99, body: { types: ["fisk"], count } });
const waresIn = (saved: readonly { readonly slug: string }[]) => saved.map(({ slug }) => slug.split("-")[0]);

test("BR-11-A slumpen väljer vilken vara som söks", async () => {
  expect(waresIn((await answerOf(fish(1))).saved)).not.toContain("lax");
});

test.each([0, 1])("BR-11-A ger varan bara %s träffar söks den vanligaste också, så att mattypen inte fattas", async (hits) => {
  const few: AnswerTo = (url, call) => (call === 1 ? Response.json({ data: [whole("räkor-0")].slice(0, hits) }) : answering()(url, call));
  const { answer, made, saved } = await answerOf({ ...fish(3), answerTo: few });
  expect(answer).toEqual({});
  expect(waresIn(saved).filter((ware) => ware === "lax")).toHaveLength(3 - hits);
  expect(made.filter((step) => step === "search")).toHaveLength(2);
});

test("BR-11-A recept av en annan mattyp än de som söks räknas inte, och efter 15 anrop är det slut", async () => {
  const { answer, made } = await answerOf({ ...fish(3), answerTo: answering(["400 g nötfärs"]) });
  expect(answer).toEqual({ problem: "nothing" });
  expect(made).toHaveLength(1 + 15 + 1);
});

const withWares = (...wares: string[]) => ({ body: { types: ["kyckling"], count: 2, wares } });
const searchedFor = (urls: readonly URL[]) => urls.filter((url) => !slugOf(url)).map(({ searchParams }) => [...searchParams].filter(([key]) => key !== "limit"));

test("SYN-6-F varorna söks först, bara med sitt namn, och två rätter till varje hämtas utöver mattyperna", async () => {
  const urls: URL[] = [];
  const { answer, saved } = await answerOf({ ...withWares("purjo", "grädde"), answerTo: (url, call) => (urls.push(url), answering()(url, call)) });
  expect(answer).toEqual({});
  expect(searchedFor(urls).map((search) => search.at(-1)?.[1])).toEqual(["purjo", "grädde", "kyckling"]);
  expect(searchedFor(urls).slice(0, 2).map((search) => search.at(-1)?.[0])).toEqual(["q", "q"]);
  expect(waresIn(saved)).toEqual(["purjo", "grädde", "kyckling", "purjo", "grädde", "kyckling"]);
});

test("SYN-6-F behövs bara rätter till varorna söks inga mattyper", async () => {
  const { made, saved } = await answerOf({ body: { types: [], wares: ["purjo"] } });
  expect(waresIn(saved)).toEqual(["purjo", "purjo"]);
  expect(made).toEqual(["claim 15", "search", "purjo-0", "purjo-1", "release"]);
});

test("SYN-6-F en rätt som inte använder varan räknas inte, och hittas inget hämtas mattyperna ändå", async () => {
  const onlyRice: AnswerTo = (url, call) => (slugOf(url)?.startsWith("purjo") ? Response.json({ data: whole(slugOf(url) ?? "", ["2 dl ris", "400 g kycklingfilé"]) }) : answering()(url, call));
  expect((await answerOf({ body: { types: [], wares: ["purjo"] }, answerTo: onlyRice })).answer).toEqual({ problem: "nothing" });
  // They are vegetarian.
  expect((await answerOf({ body: { types: [], wares: ["purjo"], wareTypes: ["fisk"] } })).answer).toEqual({ problem: "nothing" });
  const none: AnswerTo = (url, call) => ([...url.searchParams.values()].includes("purjo") ? Response.json({ data: [] }) : answering()(url, call));
  const { answer, saved } = await answerOf({ ...withWares("purjo"), answerTo: none });
  expect([answer, waresIn(saved)]).toEqual([{}, ["kyckling", "kyckling"]]);
});
