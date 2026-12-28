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

  test(`BR-13-A rader som skrollar i sidled går ända ut till skärmkanten i ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("styleguide");
    const rows = page.locator(".carousel-row, .chip-row");
    await expect(rows).toHaveCount(3);
    const sides = await rows.evaluateAll((all) => all.map((row) => [row.getBoundingClientRect().left, row.getBoundingClientRect().right]));
    expect(sides).toEqual([[0, width], [0, width], [0, width]]);
    // At rest, what is in them starts where everything else does.
    const starts = await rows.evaluateAll((all) => all.map((row) => row.firstElementChild?.getBoundingClientRect().left));
    expect(starts).toEqual([20, 20, 20]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  });
}

for (const place of [".bento-card .type-section", ".check-row-name"]) {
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
