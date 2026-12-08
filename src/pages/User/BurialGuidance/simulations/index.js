// @ts-nocheck
// One simulation per TABS entry, for each gender. Each step's `ref` names an item in
// TABS (its title, or its text when it has no title); the caption shown under the
// animation is that item, so the simulation never says more than the written guide.
import { forGender, isGendered } from "../guideData";
import mandiSteps from "./mandi";
import kafanSteps from "./kafan";
import solatSteps from "./solat";
import kuburSteps from "./kubur";

const BY_TAB = {
  management: mandiSteps,
  shrouding: kafanSteps,
  solat: solatSteps,
  burial: kuburSteps,
};

const matches = (field, ref, gender) =>
  field != null &&
  (forGender(field, gender) === ref || (isGendered(field) && Object.values(field).includes(ref)));

/** The TABS item a step refers to, as shown for this gender. */
export function findItem(tab, gender, ref) {
  for (const section of tab.sections) {
    if (section.only && section.only !== gender) continue;
    for (const item of section.items) {
      if (item.only && item.only !== gender) continue;
      if (matches(item.title, ref, gender) || matches(item.text, ref, gender)) {
        return {
          title: forGender(item.title, gender),
          text: forGender(item.text, gender),
          ar: forGender(item.ar, gender),
          meaning: forGender(item.meaning, gender),
        };
      }
    }
  }
  if (import.meta.env?.DEV) {
    console.warn(`[BurialGuidance] simulation step "${ref}" has no matching item in tab "${tab.value}" (${gender})`);
  }
  return null;
}

/** { steps } for a tab + gender, every step carrying its guide item. */
export function getSimulation(tab, gender) {
  const build = BY_TAB[tab.value];
  if (!build) return null;
  const steps = build(gender)
    .map((step) => ({ ...step, item: findItem(tab, gender, step.ref) }))
    .filter((step) => step.item);
  return steps.length ? { steps } : null;
}
