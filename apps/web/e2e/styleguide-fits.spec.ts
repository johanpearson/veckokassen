import { expect, test } from "@playwright/test";

for (const width of [360, 375, 390]) {
  test(`BR-13-A inga ord delas mitt i på /styleguide i ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("styleguide");
    await page.evaluate(async () => void (await document.fonts.ready));
    const broken = await page.getByRole("main").evaluate((main) => {
      const texts = document.createTreeWalker(main, NodeFilter.SHOW_TEXT);
      const words: string[] = [];
      /** The last part, since a letter after a hyphen has the hyphen as its first. */
      const lineOf = (text: Node, letter: number) => {
        const range = document.createRange();
        range.setStart(text, letter);
        range.setEnd(text, letter + 1);
        return [...range.getClientRects()].at(-1)?.top;
      };
      while (texts.nextNode()) {
        const { currentNode } = texts;
        for (const { 0: word, index } of (currentNode.textContent ?? "").matchAll(/[^\s\u00ad-]+/g)) {
          if (lineOf(currentNode, index) !== lineOf(currentNode, index + word.length - 1)) words.push(word);
        }
      }
      return words;
    });
    expect(broken).toEqual([]);
  });

  test(`BR-13-A karusellen går ända ut till skärmkanten i ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("styleguide");
    const row = page.locator(".carousel-row").first();
    expect(await row.boundingBox()).toMatchObject({ x: 0, width });
    // At rest, the first card starts where everything else does.
    expect(await row.getByRole("listitem").first().boundingBox()).toMatchObject({ x: 20 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  });

  test(`BR-13-A alla chips syns utan att skrolla i sidled i ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("styleguide");
    const chips = page.locator(".chip");
    await expect(chips).toHaveCount(10);
    const outside = await chips.evaluateAll((all) => all.filter((chip) => chip.getBoundingClientRect().left < 20 || chip.getBoundingClientRect().right > innerWidth - 20).map((chip) => chip.textContent));
    expect(outside).toEqual([]);
  });
}

for (const place of [".bento-card .type-section", ".check-row-name", ".chip"]) {
  test(`BR-13-A ett ord som är bredare än raden delas hellre än att sticka ut ur ${place}`, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto("styleguide");
    const room = await page
      .locator(place)
      .first()
      .evaluate((element) => {
        element.textContent = "Västerbottensostfyllningsförpackningsåtervinning";
        const words = document.createRange();
        words.selectNodeContents(element);
        const box = element.parentElement ?? element;
        const { right } = box.getBoundingClientRect();
        return right - Number.parseFloat(getComputedStyle(box).paddingRight) - words.getBoundingClientRect().right;
      });
    expect(room).toBeGreaterThanOrEqual(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  });
}
