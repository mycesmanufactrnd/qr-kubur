// @ts-nocheck
// Route for /BurialGuidance (registered in pages.config.js). Owns the tab + gender
// state and composes the written guide (BurialGuidance.jsx) with the animated step
// simulation for the current tab and gender (simulations/, one shared player).
import { useMemo, useState } from "react";
import { translate } from "@/utils/translations";
import BurialGuidance from "./BurialGuidance";
import { TABS, GENDERS } from "./guideData";
import SimulationPlayer from "./components/SimulationPlayer";
import { getSimulation } from "./simulations";

export default function BurialGuidancePage() {
  const [activeTab, setActiveTab] = useState(TABS[0].value);
  const [gender, setGender] = useState(GENDERS[0].value);

  const tab = TABS.find((t) => t.value === activeTab);
  const simulation = useMemo(() => getSimulation(tab, gender), [tab, gender]);
  const genderLabel = GENDERS.find((g) => g.value === gender).label;

  return (
    <BurialGuidance
      activeTab={activeTab}
      gender={gender}
      onTabChange={setActiveTab}
      onGenderChange={setGender}
      beforeGuide={
        simulation && (
          // keyed so switching tab or gender starts again at step 1
          <SimulationPlayer
            key={`${activeTab}-${gender}`}
            title={translate(tab.title)}
            badge={translate(genderLabel)}
            steps={simulation.steps}
          />
        )
      }
    />
  );
}
