import { Page } from "../design/Page";
import { checkTexts } from "./check.texts";
import { CheckGroup } from "./CheckGroup";
import type { sampleOf } from "./sample";

export function CheckScreen({ sample }: { sample: ReturnType<typeof sampleOf> }) {
  return (
    <Page title={checkTexts.title} link={<a href={import.meta.env.BASE_URL}>{checkTexts.home}</a>}>
      <p>{checkTexts.intro}</p>
      <CheckGroup name={checkTexts.groups.imported} recipes={sample.imported} hint={checkTexts.moreImported(sample.imported.length)} />
      <CheckGroup name={checkTexts.groups.starter} recipes={sample.starter} />
    </Page>
  );
}
