/** The site's name as a link to the original recipe. */
export function SourceLink({ url }: { url: string }) {
  return (
    <a className="source" href={url} target="_blank" rel="noreferrer">
      {new URL(url).hostname.replace(/^www\./, "")}
    </a>
  );
}
