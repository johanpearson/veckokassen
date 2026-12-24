import { Page } from "../design/Page";
import { siteOf } from "../recipes/site-of";
import { checkTexts } from "./check.texts";
import { CheckGroup } from "./CheckGroup";
import type { sampleOf } from "./sample";

export function CheckScreen({ sample }: { sample: ReturnType<typeof sampleOf> }) {
  const sites = new Set(sample.imported.map(({ url }) => url && siteOf(url)));
  return (
    <Page title={checkTexts.title} link={<a href={import.meta.env.BASE_URL}>{checkTexts.home}</a>}>
      <p>{checkTexts.intro}</p>
      <CheckGroup name={checkTexts.groups.imported} recipes={sample.imported} hint={checkTexts.imported(sample.imported.length, sites.size)} />
      <CheckGroup name={checkTexts.groups.starter} recipes={sample.starter} />
    </Page>
  );
}
