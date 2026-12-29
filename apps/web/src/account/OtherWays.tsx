import { Surface } from "../components/Surface";
import { DeleteAccount } from "../leaving/DeleteAccount";
import { RetryButton } from "./RetryButton";
import { SignOutButton } from "./SignOutButton";

/** What else an account without a household can do. */
export const OtherWays = () => (
  <Surface look="milk" className="rows-card">
    <RetryButton className="text-button" />
    <SignOutButton />
    <DeleteAccount />
  </Surface>
);
