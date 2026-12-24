import { CheckRoute } from "../check/CheckRoute";
import { TrialScreen } from "./TrialScreen";

/** Both are temporary. id is a recipe in the check, or the trial. */
export const CheckOrTrial = ({ id }: { id: string | undefined }) => (id === "receptapi" ? <TrialScreen /> : <CheckRoute id={id} />);
