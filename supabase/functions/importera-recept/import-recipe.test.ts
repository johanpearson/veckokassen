import { expect, test } from "vitest";
import type { FetchedPage } from "./page.ts";
import { importRecipe } from "./import-recipe.ts";

const recipe = {
  "@type": "Recipe",
  name: "Halloumi med kikärter",
  recipeIngredient: ["400 g halloumi", "50 g smör eller margarin", "Salt och peppar", "2 dl nötter, gärna jordnötter", "en rejäl näve bladpersilja"],
  totalTime: "PT25M",
  recipeYield: "4 portioner",
};
const url = "https://exempel.se/recept/halloumi";
const pageWith = (data: object): FetchedPage => ({ kind: "page", url, html: `<script type="application/ld+json">${JSON.stringify(data)}</script>` });

type Access = "member" | "no-household" | "signed-out";

const importWith = ({ access = "member", page = pageWith(recipe), body = JSON.stringify({ url }) }: { access?: Access; page?: FetchedPage; body?: string }) => {
  const fetched: string[] = [];
  const request = new Request("https://projekt.example/functions/v1/importera-recept", { method: "POST", body });
  const answer = importRecipe(request, {
    accessOf: async () => access,
    fetchPage: async (link) => {
      fetched.push(link);
      return page;
    },
  });
  return { answer, fetched };
};

test("BR-11-B svarar med det tolkade receptet, och BR-11-D märker den osäkra raden", async () => {
  const response = await importWith({}).answer;
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({
    title: "Halloumi med kikärter",
    servings: 4,
    minutes: 25,
    url,
    ingredients: [
      { original: "400 g halloumi", confident: true, item: "halloumi", amount: 400, unit: "g", notes: [] },
      { original: "50 g smör eller margarin", confident: true, item: "smör eller margarin", amount: 50, unit: "g", notes: [] },
      { original: "Salt och peppar", confident: true, item: "salt och peppar", amount: null, unit: null, notes: [] },
      { original: "2 dl nötter, gärna jordnötter", confident: true, item: "nötter", amount: 2, unit: "dl", notes: ["gärna jordnötter"] },
      { original: "en rejäl näve bladpersilja", confident: false, item: null, amount: null, unit: null, notes: [] },
    ],
  });
});

test("BR-11-B lämnar tid, portioner och titel tomma när sidan inte säger dem", async () => {
  const response = await importWith({ page: pageWith({ "@type": "Recipe", recipeIngredient: ["2 ägg"] }) }).answer;
  expect(await response.json()).toMatchObject({ title: null, minutes: null, servings: null });
});

test.each<[Access, number]>([
  ["signed-out", 401],
  ["no-household", 403],
])("BR-11-B hämtar inget för den som är %s", async (access, status) => {
  const { answer, fetched } = importWith({ access });
  expect((await answer).status).toBe(status);
  expect(fetched).toEqual([]);
});

test.each<[string, FetchedPage, number]>([
  ["en ogiltig länk", { kind: "invalid-link" }, 400],
  ["en sida utan recept", { kind: "page", url, html: "<h1>Hej</h1>" }, 422],
  ["en sida som inte svarar", { kind: "unreachable" }, 502],
])("BR-11-B ger %s ett eget svar", async (_, page, status) => {
  expect((await importWith({ page }).answer).status).toBe(status);
});

test.each(["", "{", "null", "[]", '{"url":5}', "{}"])("BR-11-B nekar frågan %s", async (body) => {
  const { answer, fetched } = importWith({ body });
  expect((await answer).status).toBe(400);
  expect(fetched).toEqual([]);
});
