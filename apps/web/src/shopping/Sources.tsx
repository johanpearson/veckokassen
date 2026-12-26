import { ReceptApiLink } from "../recipes/ReceptApiLink";
import { Attribution } from "../stores/Attribution";
import type { FetchedList } from "./phone-list";

interface SourcesProps {
  hasPrimat: boolean;
  list: FetchedList | undefined;
}

/** Those that ask to be named where something from them is shown. */
export const Sources = ({ hasPrimat, list }: SourcesProps) => (
  <>
    {hasPrimat && (
      <div className="from-source">
        <Attribution />
      </div>
    )}
    {list?.hasReceptApi && <ReceptApiLink />}
  </>
);
