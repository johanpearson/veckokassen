import { Segmented } from "../components/Segmented";
import { Group } from "../design/Group";
import { chooseLook, looks, useLook } from "./look";
import { profileTexts } from "./profile.texts";

const options = looks.map((look) => ({ value: look, text: profileTexts.looks[look] }));

export function LookChoice() {
  const look = useLook();
  return (
    <Group title={profileTexts.groups.look} look="form-card">
      <Segmented label={profileTexts.groups.look} options={options} value={look} onChange={chooseLook} />
    </Group>
  );
}
