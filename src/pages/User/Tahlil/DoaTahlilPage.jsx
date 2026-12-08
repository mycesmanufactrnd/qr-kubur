// @ts-nocheck
// Text version of public/DoaTahlil.pdf (Arabic, rumi, meaning in ms/en), so users don't
// have to open the PDF. The PDF is still linked from the Source box at the bottom.
import RecitationView from "./RecitationView";
import doaTahlil from "./data/doaTahlil";

export default function DoaTahlilPage() {
  return <RecitationView doc={doaTahlil} />;
}
