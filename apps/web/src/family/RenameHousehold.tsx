import { useState } from "react";
import { NameSheet } from "../design/NameSheet";
import { RowContent } from "../design/RowContent";
import { familyTexts } from "./family.texts";
import { newHouseholdTexts } from "./new-household.texts";
import { renameHousehold } from "./rename-household";

interface RenameHouseholdProps {
  /** Before. */
  name: string;
  /** Says how it went. */
  onDone: (text: string) => void;
}

export function RenameHousehold({ name, onDone }: RenameHouseholdProps) {
  const [isRenaming, setIsRenaming] = useState(false);
  const save = async (next: string) => onDone((await renameHousehold(next)) ? familyTexts.renamed(next) : familyTexts.notRenamed);
  return (
    <>
      <button type="button" className="link-row" aria-haspopup="dialog" onClick={() => setIsRenaming(true)}>
        <RowContent title={familyTexts.rename} />
      </button>
      {isRenaming && <NameSheet title={familyTexts.rename} texts={newHouseholdTexts} action={familyTexts.save} name={name} onSave={save} onClose={() => setIsRenaming(false)} />}
    </>
  );
}
