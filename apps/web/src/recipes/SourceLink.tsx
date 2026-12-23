import { siteOf } from "./site-of";

/** The site's name as a link to the original recipe. */
export function SourceLink({ url }: { url: string }) {
  return (
    <a className="source" href={url} target="_blank" rel="noreferrer">
      {siteOf(url)}
    </a>
  );
}
