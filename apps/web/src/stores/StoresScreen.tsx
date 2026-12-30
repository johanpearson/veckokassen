import type { FormEvent } from "react";
import { RetryButton } from "../account/RetryButton";
import { Surface } from "../components/Surface";
import { PlainPage } from "../design/PlainPage";
import { Tabs } from "../navigation/Tabs";
import { familyUrl } from "../family/family-url";
import { StoreList } from "./StoreList";
import { storesTexts } from "./stores.texts";
import { ToWares } from "./ToWares";
import { type StoresStatus, useStores } from "./use-stores";

const statusTexts = { ...storesTexts.problems, finding: storesTexts.finding, notSaved: storesTexts.notSaved, unreachable: storesTexts.unreachable };
const statusText = (status: StoresStatus) => (typeof status === "string" ? statusTexts[status] : storesTexts.found(status.found));

export function StoresScreen() {
  const { stores, status, saves, find, change } = useStores();
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void find(String(new FormData(event.currentTarget).get("place")));
  };

  return (
    <PlainPage title={storesTexts.title} back={{ href: familyUrl, name: storesTexts.family }} tabs={<Tabs shown="family" />}>
      <ToWares stores={stores} saves={saves} />
      <p>{storesTexts.intro}</p>
      {stores && (
        <Surface look="milk" className="form-card">
          <form className="form find-stores" noValidate onSubmit={submit}>
            <label htmlFor="place">{storesTexts.place}</label>
            <div className="add-row">
              <input id="place" name="place" autoComplete="off" />
              <button type="submit" className="mark" disabled={status === "finding"}>
                {storesTexts.find}
              </button>
            </div>
          </form>
        </Surface>
      )}
      <output>{status && statusText(status)}</output>
      {status === "unreachable" && <RetryButton className="text-button" />}
      {!stores && !status && <p>{storesTexts.loading}</p>}
      {stores && stores.length > 0 && <StoreList stores={stores} onChange={change} />}
    </PlainPage>
  );
}
