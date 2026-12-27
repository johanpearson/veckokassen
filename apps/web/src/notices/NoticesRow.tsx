import { noticesTexts } from "./notices.texts";
import { NoticesSwitch } from "./NoticesSwitch";
import { canShowNotices, hasKey } from "./phone-notices";

export function NoticesRow() {
  if (!hasKey) return null;
  if (canShowNotices()) return <NoticesSwitch />;
  return (
    <div className="link-row">
      <span>
        <strong>{noticesTexts.title}</strong>
        <span className="support">{noticesTexts.unsupported}</span>
      </span>
    </div>
  );
}
