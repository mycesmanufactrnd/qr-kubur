// @ts-nocheck
// Text version of public/Talqin.pdf (Arabic, rumi, meaning in ms/en), so users don't
// have to open the PDF. The PDF is still linked from the Source box at the bottom.
import RecitationView from "./RecitationView";
import talqin from "./data/talqin";

export default function TalqinPage() {
  return <RecitationView doc={talqin} />;
}
