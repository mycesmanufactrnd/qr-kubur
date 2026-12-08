// @ts-nocheck
// Text version of public/Tahlil.pdf (Arabic, rumi, meaning in ms/en), so users don't
// have to open the PDF. The PDF is still linked from the Source box at the bottom.
import RecitationView from "./RecitationView";
import tahlil from "./data/tahlil";

export default function TahlilPage() {
  return <RecitationView doc={tahlil} />;
}
