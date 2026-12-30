import { Group } from "../design/Group";
import { RowContent } from "../design/RowContent";
import type { ApiUsage } from "./api-usage";
import { apiUsageTexts } from "./api-usage.texts";

/** Whether what the households share is enough for them all. */
export function ApiUsageRows({ usage }: { usage: ApiUsage }) {
  return (
    <Group title={apiUsageTexts.title} look="rows-card">
      <ul className="family-list" aria-label={apiUsageTexts.title}>
        {apiUsageTexts.rows(usage).map((row) => (
          <li key={row.title}>
            <div className="member">
              <RowContent {...row} isPlain />
            </div>
          </li>
        ))}
      </ul>
    </Group>
  );
}
