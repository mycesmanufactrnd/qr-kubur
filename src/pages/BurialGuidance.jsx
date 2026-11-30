// @ts-nocheck
import { useState } from "react";
import { ChevronLeft, ChevronRight, ExternalLink, Info } from "lucide-react";

import BackNavigation from "@/components/BackNavigation";
import { translate } from "@/utils/translations";

// Funeral Management Guide (Management + Shrouding + Solat + Burial tabs, in the order the rites happen). Was "SolatJenazah" — App.jsx
// redirects the old /SolatJenazah URL here.
//
// The step text is our own summary of each source PDF, not a copy: the JAKIM book forbids
// reproducing any part of it without written permission. The original stays one tap away
// ("Open Full PDF"). Only write what the source PDF states — never add a ruling it does not.
//
// Content shape — every English string is a translate() key:
//   pdf, credit — may be { male, female } when each gender has its own source
//   special  — the "specific to a male/female deceased" card, per gender
//   sections — { heading, numbered?, only?, items, note? }
//   item     — { title?, text?, ar?, meaning?, image?, only? }
//              `text`, `ar` and `meaning` may be { male, female } when the wording differs by
//              gender; `only` hides the item (or section) for the other gender. `ar` is Arabic
//              shown as-is (not translated); a string array renders one line per entry.
//              `image` is a path under public/; it may also be { male, female }, and a gender
//              left out simply shows no picture.
//
// `credit` = source attribution rows shown under the guide, taken from each PDF's own cover/
// copyright page. `label` is a translate() key; `value` is a proper noun (title, names,
// publisher) and is kept as-is. Only list what the PDF itself states — never guess a source.

const SAME_GENDER_HEIRS = {
  male: "Best handled by the closest heirs — starting with the children, then other male heirs.",
  female: "Best handled by the closest heirs — starting with the children, then other female heirs.",
};
const LAYERS = {
  male: "3 layers of shroud cloth (sunat).",
  female: "5 layers of shroud cloth (sunat).",
};
const IMAM_STANDS = {
  male: "The imam stands level with the head.",
  female: "The imam stands level with the waist.",
};
const HEAD_SIDE = {
  male: "The head is placed on the imam's left.",
  female: "The head is placed on the imam's right.",
};
const KERANDA_MAKRUH =
  "A keranda (coffin) is makruh unless the ground is wet or soft, or the body cannot be laid properly without one.";
const KERANDA_NO_MAHRAM = "A keranda may also be used for a woman with no mahram.";

// Bathing is split by gender: each gender has its own source PDF, steps and pictures. The step
// pictures are taken from Panduan_Mandi_Jenazah_Lelaki.pdf (public/burial-guide/); the women's
// PDF has photos only, no step sketches.
const MANDI_IMG = "/burial-guide/mandi-";
const KAFAN_IMG = "/burial-guide/kafan-";
// Solat and burial pictures are cropped from pages of PanduanSolatJenazah.pdf and the scanned
// PanduanPengebumianJenazah.pdf (their diagrams are drawn on the page, not separate images).
const SOLAT_IMG = "/burial-guide/solat-";
const KUBUR_IMG = "/burial-guide/kubur-";
const WHO_BATHES = {
  male: "Men bathe a male deceased. A wife may bathe her husband.",
  female: "Women bathe a female deceased. Men may not, except her husband or mahram.",
};
const NO_ONE_TO_BATHE = {
  male: "If only non-mahram women are present, do tayamum through a cloth instead of bathing.",
  female: "If no woman, husband or mahram is present, do tayamum only — other men may not bathe her.",
};
const FEMALE_NAILS_JEWELLERY =
  "Remove nail polish that stops water reaching the nails, and all jewellery. Henna can stay.";

const TABS = [
  {
    value: "management",
    label: "Management",
    title: "Guide to Managing the Deceased",
    pdf: {
      male: "/Panduan_Mandi_Jenazah_Lelaki.pdf",
      female: "/Panduan_Mandi_Jenazah_Wanita.pdf",
    },
    // Kept to a few words on purpose: the full rules are in the sections below.
    special: {
      male: [
        "Bathed by men, or his wife.",
        "Cover the aurat (navel to knee).",
        "Only non-mahram women? Tayamum instead.",
      ],
      female: [
        "Bathed by women, or her husband or mahram.",
        "Cover the whole body; the face too (sunat).",
        "None of them present? Tayamum instead.",
        "Braid the hair in three, laid behind her.",
        "Remove nail polish and jewellery.",
      ],
    },
    sections: [
      {
        heading: "Ruling",
        items: [
          {
            text: "Bathing, shrouding, praying over and burying a Muslim who has died is fardu kifayah — a duty on the community, fulfilled when some people do it.",
          },
          {
            text: "A martyr killed in battle is not bathed or prayed over — only shrouded and buried.",
          },
        ],
      },
      {
        heading: "Right after death",
        numbered: true,
        items: [
          { text: "Close the eyes and tie the chin with a strip of cloth, knotted on the head, so the mouth stays closed." },
          { text: "Gently soften the joints so the body does not stiffen and is easier to bathe and shroud." },
          { text: "Place something moderately heavy on the stomach so it does not swell." },
          { text: "Lay the body facing the qiblah, hands on the chest as in prayer, and cover the whole body with cloth." },
          { text: "Family and friends may recite al-Quran — at least al-Fatihah — and pray for the deceased's forgiveness." },
        ],
      },
      {
        heading: "What counts as a bath",
        items: [
          { text: "Bathing means pouring water over the whole body after removing any najis." },
          {
            text: "For a woman, the water must also reach the part of the private area that is open when squatting.",
            only: "female",
          },
          {
            text: "In an emergency (no supplies, or many deceased), it is enough to remove the najis and pour water over the whole body.",
          },
          {
            text: "Bathe an odd number of times (at least three), with a little camphor in the last — unless the deceased was in ihram.",
          },
        ],
      },
      {
        heading: "Who may bathe",
        only: "male",
        items: [
          { text: WHO_BATHES.male },
          { text: NO_ONE_TO_BATHE.male },
          {
            text: "Best: son, grandson, father, grandfather, brother, nephew, uncles, then the imam or ruler.",
          },
          { text: "Choose someone trustworthy who will keep any faults of the deceased private." },
          { text: "Do not look at the aurat, and touch it only through a cloth." },
          { text: "A young boy may be bathed by men, then by women." },
        ],
      },
      {
        heading: "Who may bathe",
        only: "female",
        items: [
          { text: WHO_BATHES.female, image: `${MANDI_IMG}wanita-petugas.jpg` },
          { text: NO_ONE_TO_BATHE.female },
          { text: "A young girl may be bathed by men." },
          {
            text: "Put close family who know how and are trustworthy first; otherwise someone knowledgeable and trustworthy.",
          },
        ],
      },
      {
        heading: "Before you start",
        only: "male",
        items: [
          { text: "A closed, raised bathing place — a board, bed or bathing table." },
          {
            text: "Gloves, apron, a cloth to cover the aurat and a cloth for the hands.",
            image: `${MANDI_IMG}lelaki-petugas.jpg`,
          },
          { text: "Clean water, soap, camphor, cotton buds, a towel and a loincloth (cawat)." },
          { text: "Trustworthy male helpers — about five or fewer." },
        ],
      },
      {
        heading: "Before you start",
        only: "female",
        items: [
          {
            text: "A bathing place raised from the floor, with holes for the water to drain.",
            image: `${MANDI_IMG}wanita-bilik.jpg`,
          },
          { text: "Gloves and apron, soap and bidara leaves, camphor." },
          { text: "Buckets, a tub and a water scoop." },
          { text: "A thin sarong to cover the body; a towel, cotton buds and a comb." },
          { text: FEMALE_NAILS_JEWELLERY },
          { text: "If she died during haid or nifas, one normal bath is enough." },
        ],
      },
      {
        heading: "Bathing steps",
        only: "male",
        numbered: true,
        // Follows Panduan_Mandi_Jenazah_Lelaki.pdf, which gives wuduk AFTER the bath (step 15);
        // the women's guide gives it before (step 11). Have an ustaz confirm the order.
        items: [
          {
            title: "Move to the bathing place",
            text: "Move the body to a closed bathing place. Keep the aurat covered, be gentle, and let only the helpers in.",
            image: `${MANDI_IMG}lelaki-01.jpg`,
          },
          {
            title: "Put on gloves",
            text: "Helpers put on gloves and an apron before touching the body.",
          },
          {
            title: "Wet the whole body",
            text: "Pour plain water over the body from head to feet.",
            image: `${MANDI_IMG}lelaki-03.jpg`,
          },
          {
            title: "Raise the upper body",
            text: "Lift the head and upper body to chest level so waste in the stomach can come out.",
            image: `${MANDI_IMG}lelaki-04.jpg`,
          },
          {
            title: "Press the stomach",
            text: "Gently press the stomach through a cloth. If waste comes out, clean the private parts with a covered hand.",
            image: `${MANDI_IMG}lelaki-05.jpg`,
          },
          {
            title: "Wash with soapy water",
            text: "Pour soapy water over the body and wash it.",
            image: `${MANDI_IMG}lelaki-06.jpg`,
          },
          {
            title: "Clean the small places",
            text: "Use cotton buds to clean the teeth, nose, ears, armpits, between the fingers and the hair.",
            image: `${MANDI_IMG}lelaki-07.jpg`,
          },
          {
            title: "Rinse with the niat",
            text: "Wash every limb with soapy water, then rinse with clean water while making the niat:",
            image: `${MANDI_IMG}lelaki-08.jpg`,
            ar: "نَوَيْتُ الْغُسْلَ لِهَذَا الْمَيِّتِ لِلّٰهِ تَعَالَى",
            meaning: "I intend to bathe this deceased man for Allah Ta'ala.",
          },
          {
            title: "Pour from head to feet",
            text: "Lay the body on its back and pour clean water from head to feet three times, then over the right side three times.",
            image: `${MANDI_IMG}lelaki-09.jpg`,
          },
          {
            title: "Left side",
            text: "Pour water over the left side three times.",
            image: `${MANDI_IMG}lelaki-10.jpg`,
          },
          {
            title: "Wash the right side of the back",
            text: "Turn the body onto its left side and wash the right side of the back.",
            image: `${MANDI_IMG}lelaki-11.jpg`,
          },
          {
            title: "Wash the left side of the back",
            text: "Turn the body onto its right side and wash the left side of the back. Lay it back down and pour water from head to feet again.",
            image: `${MANDI_IMG}lelaki-12.jpg`,
          },
          {
            title: "Prepare camphor water",
            text: "Mix a little camphor into a container of water.",
            image: `${MANDI_IMG}lelaki-13.jpg`,
          },
          {
            title: "Cover and pour camphor water",
            text: "Cover the body with a thin cloth and pour the camphor water over it from head to feet.",
            image: `${MANDI_IMG}lelaki-14.jpg`,
          },
          {
            title: "Wuduk",
            text: "Give the deceased wuduk as for a living person, with the niat:",
            ar: "نَوَيْتُ الْوُضُوءَ لِهَذَا الْمَيِّتِ لِلّٰهِ تَعَالَى",
            meaning: "I intend wuduk for this deceased man for Allah Ta'ala.",
          },
          {
            title: "Dry the body",
            text: "Dry the body with a towel, put on a loincloth (cawat) and cover the whole body with cloth.",
          },
          {
            title: "Carry to the shrouding place",
            text: "Anything that came off the body, such as hair or nails, goes into the shroud with it.",
          },
        ],
        note: "Uncircumcised boy: if the najis under the foreskin cannot be cleaned properly, do tayamum.",
      },
      {
        heading: "Bathing steps",
        only: "female",
        numbered: true,
        // Follows Panduan_Mandi_Jenazah_Wanita.pdf. Its niat reads "لِهَذَا الْمَيِّتَةِ"; "لِهَذِهِ"
        // is the grammatical form used here. Have an ustaz check both lines.
        items: [
          {
            title: "Bathing place",
            text: "Lay her on a bathing place slightly raised from the floor.",
          },
          {
            title: "Position",
            text: "Lay her on her back, lengthwise, with face, chest and soles toward the qiblah.",
          },
          {
            title: "A private place",
            text: "Bathe her in a quiet, closed place such as a room, with no one passing by.",
          },
          {
            title: "Cover the body",
            text: "Cover the whole body, ideally with a thin sarong so water soaks through and the bather can reach under it to wash.",
          },
          {
            title: "Cover the face",
            text: "It is sunat to cover the face while carrying her in and throughout the bath.",
          },
          {
            title: "Raise the head slightly",
            text: "So the water flows toward the feet.",
          },
          {
            title: "Keep water away from the body",
            text: "Place the tub or buckets away so used water does not splash back in.",
          },
          {
            title: "Empty the stomach",
            text: "Lean her slightly against the bather's right knee, right hand between the shoulder blades and thumb at the nape so the head does not drop. Gently massage the stomach with the left hand while a helper pours plenty of water. Burning gaharu or incense is good.",
          },
          {
            title: "Lay her back down",
            text: "Lay her on her back again, as before.",
          },
          {
            title: "Clean teeth, nose, ears and nails",
            text: "Use a soft tooth stick or cotton buds until clean.",
          },
          {
            title: "Wuduk",
            text: "Give her wuduk before the bath (sunat), with the niat:",
            ar: "نَوَيْتُ الْوُضُوءَ لِهَذِهِ الْمَيِّتَةِ لِلّٰهِ تَعَالَى",
            meaning: "I intend the sunat wuduk for this deceased woman for Allah Ta'ala.",
          },
          {
            title: "Begin the bath with the niat",
            text: "Bathe from head to feet, covering the whole body. The niat in the heart is enough; saying it is sunat:",
            ar: "نَوَيْتُ الْغُسْلَ لِهَذِهِ الْمَيِّتَةِ لِلّٰهِ تَعَالَى",
            meaning: "I intend the obligatory bath for this deceased woman for Allah Ta'ala.",
          },
          {
            title: "Head, face, neck and hair",
            text: "Wash with water mixed with bidara or soap. Untie the hair so water reaches the scalp, comb it gently, braid it into three and lay it behind her. Any hair that falls must be collected and put in the shroud.",
          },
          {
            title: "Front, right side",
            text: "Shoulder, armpit, arm, hand, chest, stomach, private parts, groin, thigh and calf, down to the toes and nails.",
          },
          {
            title: "Front, left side",
            text: "The same on the left side.",
          },
          {
            title: "Back, right side",
            text: "Turn her onto her left side and wash the right side and back, down to the heels and soles.",
          },
          {
            title: "Back, left side",
            text: "Turn her onto her right side and wash the left side and back the same way.",
          },
          {
            title: "Rinse",
            text: "Rinse the whole body with plain water to remove the soap and bidara.",
          },
          {
            title: "Camphor water",
            text: "Pour water with a little camphor over the whole body, front and back. This completes one full bath.",
          },
          {
            title: "Repeat at least three times",
            text: "It is sunat to bathe at least three times.",
          },
          {
            title: "Add more if needed",
            text: "Five, seven or more — always an odd number — until she is fully clean.",
          },
          {
            title: "Dry the body",
            text: "Dry the whole body, then carry her to the shrouding place.",
          },
        ],
      },
    ],
    credit: {
      male: [
        { label: "Title", value: "Panduan Cara Memandikan Jenazah Lelaki", italic: true },
        { label: "Author", value: "Muhamad Naim Abd Manaf" },
        { label: "Website", value: "AkuIslam.com", href: "https://akuislam.com" },
        { label: "Updated", value: "12/03/2025" },
        { label: "Also referenced", value: "Panduan Mengurus Jenazah — JAKIM, 2015" },
      ],
      female: [
        { label: "Title", value: "Panduan Cara Memandikan Jenazah Wanita", italic: true },
        { label: "Author", value: "Hannani Juhari" },
        { label: "Website", value: "taqwa.my", href: "https://taqwa.my" },
        { label: "Updated", value: "24/07/2023" },
        {
          label: "References",
          value:
            "Al-Kafi #1050, Pejabat Mufti Wilayah Persekutuan; Panduan Pengurusan Jenazah dan Pusara Orang Islam Menurut Syarak, Jabatan Mufti Negeri Pulau Pinang",
        },
        { label: "Also referenced", value: "Panduan Mengurus Jenazah — JAKIM, 2015" },
      ],
    },
  },
  {
    value: "shrouding",
    label: "Shrouding",
    title: "Shrouding Guide",
    // Each gender has its own PDF, both re-arranged from the AkuIslam article below. Same 13
    // steps; only the cloth (3 sheets vs 5 pieces) and the women's dressing step differ.
    // Pictures (public/burial-guide/kafan-*) are the sketches from those PDFs, attached to the
    // step each PDF puts them under. The women's PDF reuses some men's sketches and has none for
    // steps 1 and 7-11, so those images are male-only.
    pdf: {
      male: "/Panduan_Kafan_Jenazah_Lelaki.pdf",
      female: "/Panduan_Kafan_Jenazah_Wanita.pdf",
    },
    special: {
      male: [LAYERS.male, "No shirt or turban."],
      female: [
        LAYERS.female,
        "Sarong, shirt, headscarf and two wrapping sheets.",
        "Shrouded by women, or her husband or mahram.",
        "Braided hair laid behind her.",
        "The sketches show men preparing the cloth; for her, women do the same steps.",
      ],
    },
    sections: [
      {
        heading: "Ruling",
        items: [
          { text: "Shrouding is fardu kifayah: once some Muslims do it properly, the duty is lifted from the rest." },
          {
            text: "Unlike bathing, the one who shrouds need not be mukallaf — a shroud put on by a child or a non-Muslim still counts.",
          },
          {
            text: "Best done by women, or by her husband or mahram.",
            only: "female",
          },
        ],
      },
      {
        heading: "What you need",
        items: [
          {
            text: "White shroud cloth — enough to cover the whole body.",
            image: `${KAFAN_IMG}peralatan.jpg`,
          },
          {
            text: {
              male: "Three or five ties, usually cut from the shroud cloth.",
              female: "Five ties, cut from the shroud cloth.",
            },
          },
          { text: "Scissors and cotton wool." },
          { text: "Sandalwood powder, attar oil (perfume) and rose water." },
        ],
      },
      {
        heading: "Layers and size",
        items: [
          {
            text: LAYERS,
            image: { male: `${KAFAN_IMG}lapis-lelaki.jpg`, female: `${KAFAN_IMG}lapis-wanita.jpg` },
          },
          {
            text: "Three white sheets wrap the whole body, with no shirt or turban — as the Prophet ﷺ was shrouded (al-Bukhari and Muslim).",
            only: "male",
          },
          { text: "Sarong — from the waist to the feet.", only: "female" },
          { text: "Shirt (baju kurung) — covers the body.", only: "female" },
          { text: "Headscarf — covers the head and hair.", only: "female" },
          { text: "Two wrapping sheets — wrap the whole body, head to feet.", only: "female" },
          { text: "Adult: leave about 2 feet of extra cloth at the head and feet." },
          { text: "Child: leave about 1 foot extra at the head and feet." },
          {
            text: {
              male: "If cloth is short, one sheet that covers the whole body is enough.",
              female:
                "If cloth is short, one sheet is enough — or a few sheets wrapped together, without making the sarong, shirt and headscarf.",
            },
          },
        ],
      },
      {
        heading: "Step by step",
        numbered: true,
        items: [
          {
            title: "Lay out the ties",
            text: {
              male: "Lay three or five ties where the body will rest, before the cloth.",
              female: "Lay five ties where the body will rest, before the cloth.",
            },
            image: { male: `${KAFAN_IMG}01.jpg` },
          },
          {
            title: "Measure the body",
            text: "Measure the length carefully and add the extra cloth for the head and feet.",
            image: { male: `${KAFAN_IMG}02.jpg`, female: `${KAFAN_IMG}01.jpg` },
          },
          {
            title: "Cut the cloth",
            text: {
              male: "Cut three sheets to size.",
              female: "Cut five pieces: two wrapping sheets, a sarong, a shirt and a headscarf.",
            },
            image: `${KAFAN_IMG}03.jpg`,
          },
          {
            title: "Lay the cloth",
            text: {
              male: "Stack the three sheets on top of the ties.",
              female:
                "Stack the two wrapping sheets on the ties. Place the sarong from waist to feet, the shirt at the body and the headscarf at the head.",
            },
            image: `${KAFAN_IMG}04.jpg`,
          },
          {
            title: "Add the cotton",
            text: "Spread cotton lengthwise along the middle of the cloth.",
            image: `${KAFAN_IMG}05.jpg`,
          },
          {
            title: "Sandalwood powder",
            text: "Sprinkle sandalwood powder on the cotton.",
            image: `${KAFAN_IMG}06.jpg`,
          },
          {
            title: "Lay the body down",
            text: "Lift the body gently onto the cloth. Cover the private parts, face, both breasts, both ears and both heels with cotton.",
            image: { male: `${KAFAN_IMG}07.jpg` },
          },
          {
            title: "Sandalwood again",
            text: "Sprinkle sandalwood powder again on the cotton over the body.",
            image: { male: `${KAFAN_IMG}08.jpg` },
          },
          {
            title: "Wrap the shroud",
            text: "Fold the sheets over the body one at a time, from the top layer to the bottom.",
            image: `${KAFAN_IMG}09.jpg`,
            only: "male",
          },
          {
            title: "Dress, then wrap",
            text: "Put on the sarong, then the shirt, then the headscarf, with the three-braided hair laid behind her. Then fold the two wrapping sheets over her one at a time, top layer to bottom.",
            only: "female",
          },
          {
            title: "Tie the shroud",
            text: {
              male: "Tie three or five ties, starting at the feet, then the knees and waist. Use slip knots — they are undone again in the grave.",
              female: "Tie the five ties, starting at the feet, then the knees and waist. Use slip knots — they are undone again in the grave.",
            },
            image: { male: `${KAFAN_IMG}10.jpg` },
          },
          {
            title: "Family's last look",
            text: "Leave the face open so the family can see the deceased one last time.",
            image: { male: `${KAFAN_IMG}11.jpg` },
          },
          {
            title: "Tie at the neck and head",
            text: "Tie the ties at the neck and above the head once the deceased is ready to be prayed over or carried.",
            image: `${KAFAN_IMG}12.jpg`,
          },
          { title: "Rose water and perfume", text: "Once tied, sprinkle rose water and apply perfume." },
        ],
        note: "The funeral prayer is not valid before the bath and makruh before the shroud — so pray only after both.",
      },
      {
        heading: "Related rulings",
        items: [
          {
            text: "If the deceased asked to be shrouded in cloth they prepared, scholars differ. Ibn Hajar al-Haitami and others say it must be honoured, like a will to pay debts from the estate.",
          },
          { text: "If the grave is already filled in, do not dig it up just to shroud the deceased." },
          {
            text: "If a grave is reopened and the shroud is gone, the deceased must be shrouded — paid from their estate, by whoever had to support them, from waqf, Baitulmal, or by a wealthy Muslim.",
          },
          { text: "According to al-Mawardi, once the estate is divided, the heirs need not pay for it; it is only sunat." },
          { text: "If the body may fall apart, laying the cloth over it is enough." },
          { text: "If animals have eaten the body, it is better to leave the shrouding; the heirs decide." },
          { text: "Heirs may kiss the deceased (sunat), but not others for whom touching is haram." },
        ],
      },
    ],
    credit: [
      {
        label: "Title",
        value: "Cara Mengkafankan Jenazah (Panduan Lengkap)",
        italic: true,
      },
      { label: "Author", value: "Muhamad Naim Abd Manaf" },
      {
        label: "Website",
        value: "AkuIslam.com",
        href: "https://akuislam.com/panduan/cara-mengkafankan-jenazah/#h-hukum-mengkapankan-jenazah",
      },
      { label: "Updated", value: "18/10/2025" },
    ],
  },
  {
    value: "solat",
    label: "Solat",
    title: "Funeral Prayer Guide",
    pdf: "/PanduanSolatJenazah.pdf",
    special: {
      male: [IMAM_STANDS.male, HEAD_SIDE.male, "Qamat, niat and doa use the male form (-hu)."],
      female: [IMAM_STANDS.female, HEAD_SIDE.female, "Qamat, niat and doa use the female form (-ha)."],
    },
    sections: [
      {
        heading: "Conditions",
        items: [
          {
            text: "Same conditions as other prayers: aurat covered, body and clothes free of najis, facing the qiblah.",
          },
          { text: "The deceased has been bathed and shrouded." },
          {
            text: "The deceased is placed in front of those praying, except for solat ghaib or prayer at the grave.",
          },
        ],
      },
      {
        heading: "7 pillars",
        items: [
          {
            text: "Niat, standing, four takbir, al-Fatihah, selawat, doa for the deceased, and salam. No ruku' or sujud.",
          },
          { text: "Recite quietly, even at night." },
        ],
      },
      {
        heading: "Positioning",
        items: [
          { text: IMAM_STANDS, image: `${SOLAT_IMG}kedudukan.jpg` },
          { text: HEAD_SIDE },
          {
            text: "Best prayed in the mosque, with the congregation in three rows (saf).",
            image: `${SOLAT_IMG}saf.jpg`,
          },
        ],
      },
      {
        heading: "How to pray",
        numbered: true,
        // Arabic is copied from PanduanSolatJenazah.pdf except where noted. Have an ustaz check
        // every line before release.
        items: [
          {
            title: "Qamat",
            text: "Said before the prayer.",
            // Female form: the PDF prints "عَلَى مَيِّتَةِ الْحَاضِرِ"; this is the standard
            // grammatical form.
            ar: {
              male: "اَلصَّلَاةَ جَامِعَةً، اَلصَّلَاةَ عَلَى الْمَيِّتِ الْحَاضِرِ، اَلصَّلَاةَ رَحِمَكُمُ اللّٰهُ",
              female: "اَلصَّلَاةَ جَامِعَةً، اَلصَّلَاةَ عَلَى الْمَيِّتَةِ الْحَاضِرَةِ، اَلصَّلَاةَ رَحِمَكُمُ اللّٰهُ",
            },
          },
          {
            title: "Reply to the qamat",
            text: "Everyone present replies with:",
            ar: "اَلصَّلَاةُ لَا إِلٰهَ إِلَّا اللّٰهُ",
          },
          {
            title: "Niat",
            text: "Intend in the heart at the first takbir. Spoken form (as makmum):",
            // Female form: the PDF prints "هَذَا الْمَيِّتَةِ"; "هَذِهِ" is the grammatical form.
            ar: {
              male: "أُصَلِّي عَلَى هَذَا الْمَيِّتِ أَرْبَعَ تَكْبِيرَاتٍ فَرْضَ الْكِفَايَةِ مَأْمُومًا لِلّٰهِ تَعَالَى",
              female: "أُصَلِّي عَلَى هَذِهِ الْمَيِّتَةِ أَرْبَعَ تَكْبِيرَاتٍ فَرْضَ الْكِفَايَةِ مَأْمُومًا لِلّٰهِ تَعَالَى",
            },
          },
          {
            title: "1st takbir — al-Fatihah",
            text: "Raise both hands and say Allahu Akbar, read A'uzubillah, then al-Fatihah. No doa iftitah.",
            image: `${SOLAT_IMG}takbir.jpg`,
            ar: "اَللّٰهُ أَكْبَرُ",
            meaning: "Allah is the Greatest.",
          },
          {
            title: "2nd takbir — selawat",
            text: "Say the short selawat below; Selawat Ibrahimiyyah is best.",
            ar: "اَللّٰهُمَّ صَلِّ عَلَى سَيِّدِنَا مُحَمَّدٍ",
            meaning: "O Allah, send blessings upon our master Muhammad.",
          },
          {
            title: "3rd takbir — doa for the deceased",
            ar: {
              male: "اَللّٰهُمَّ اغْفِرْ لَهُ وَارْحَمْهُ وَعَافِهِ وَاعْفُ عَنْهُ",
              female: "اَللّٰهُمَّ اغْفِرْ لَهَا وَارْحَمْهَا وَعَافِهَا وَاعْفُ عَنْهَا",
            },
            meaning: {
              male: "O Allah, forgive him, have mercy on him, keep him safe and pardon him.",
              female: "O Allah, forgive her, have mercy on her, keep her safe and pardon her.",
            },
          },
          {
            title: "4th takbir — doa",
            // The PDF gives only the male form; the female form is the standard -ha wording.
            ar: {
              male: "اَللّٰهُمَّ لَا تَحْرِمْنَا أَجْرَهُ وَلَا تَفْتِنَّا بَعْدَهُ وَاغْفِرْ لَنَا وَلَهُ",
              female: "اَللّٰهُمَّ لَا تَحْرِمْنَا أَجْرَهَا وَلَا تَفْتِنَّا بَعْدَهَا وَاغْفِرْ لَنَا وَلَهَا",
            },
            meaning: {
              male: "O Allah, do not deprive us of his reward, do not test us after him, and forgive us and him.",
              female: "O Allah, do not deprive us of her reward, do not test us after her, and forgive us and her.",
            },
          },
          { title: "Salam", text: "Give salam to end the prayer." },
          {
            title: "Doa after the prayer",
            // The PDF gives only the meaning of this doa, no Arabic.
            text: "O Allah, forgive and have mercy on the deceased, keep them safe and pardon them; honour their place and widen their grave; wash them with water, snow and hail; cleanse their faults as white cloth is cleansed of dirt; give them a better home, family and spouse; admit them to Paradise and protect them from the punishment of the grave and of the Fire.",
          },
        ],
      },
    ],
    // The PDF names no author or publisher — add them here once known.
    credit: [{ label: "Title", value: "E-Book Panduan Solat Jenazah", italic: true }],
  },
  {
    value: "burial",
    label: "Burial",
    title: "Burial Guide",
    pdf: "/PanduanPengebumianJenazah.pdf",
    special: {
      male: [SAME_GENDER_HEIRS.male, KERANDA_MAKRUH],
      female: [
        SAME_GENDER_HEIRS.female,
        "A cloth screen from onlookers is especially encouraged while she is lowered.",
        KERANDA_NO_MAHRAM,
      ],
    },
    sections: [
      {
        heading: "Heirs' duties",
        items: [
          { text: "Inform family and the kariah of the death." },
          { text: SAME_GENDER_HEIRS },
          {
            text: "Costs are best paid from the deceased's own estate; the mosque, takaful or khairat may also help.",
          },
          {
            text: "Settle the deceased's debts — to people, and to Allah such as zakat, nazar, fidyah and kaffarah.",
          },
          {
            text: "Carry out the wasiat — no more than one third of the estate — and divide the inheritance by faraid without delay.",
          },
        ],
      },
      {
        heading: "The grave",
        items: [
          {
            text: "Bury in the cemetery set by the authorities, preferably near where the person died.",
          },
          { text: "Make sure the grave faces the qiblah correctly." },
          { text: "Usual size: at least 6 feet deep and 2 feet wide (1.8 m × 0.6 m)." },
          {
            text: "Hard soil: a side niche (lahad) is better. Soft soil: a middle trench (teraju) is better.",
            image: `${KUBUR_IMG}lahad-teraju.jpg`,
          },
          {
            text: "A grave is only reopened for serious reasons, such as the deceased not facing the qiblah or not being bathed — refer to the religious authorities.",
          },
        ],
      },
      {
        heading: "Carrying to the grave",
        items: [
          { text: "Men are encouraged to follow the deceased to the grave; for women it is makruh." },
          { text: "Walk in front of the deceased." },
          { text: "Carry by hand on the shoulders; a vehicle is allowed." },
          { text: "Enter the cemetery head first." },
        ],
      },
      {
        heading: "Lowering into the grave",
        items: [
          {
            text: "Say while lowering:",
            ar: "بِسْمِ اللّٰهِ وَعَلَى سُنَّةِ رَسُوْلِ اللّٰهِ صَلَّى اللّٰهُ عَلَيْهِ وَسَلَّمَ",
            meaning: "In the name of Allah, and upon the sunnah of the Messenger of Allah ﷺ.",
          },
          {
            text: "Men lower the deceased — best are the family, and men who know the rites and are pious.",
          },
          { text: "Use an odd number of people." },
          {
            text: {
              male: "A screen from onlookers is sunat while lowering.",
              female: "A cloth screen from onlookers is especially encouraged while she is lowered.",
            },
          },
          {
            text: "Avoid burying at sunrise, midday zenith and sunset (makruh). Night burial is allowed.",
          },
        ],
      },
      {
        heading: "Position in the grave",
        items: [
          { text: "Lay the deceased on the right side, chest and face toward the qiblah (wajib)." },
          { text: "Place a soil pillow under the head." },
          { text: "Untie all the shroud ties." },
          { text: "Open the shroud at the face and rest the right cheek on the soil." },
          { text: KERANDA_MAKRUH },
          { text: KERANDA_NO_MAHRAM, only: "female" },
          {
            text: "If a keranda is used, tilt it toward the qiblah, untie the ties, and prop the cheek, back, shoulders and knees with soil so the body does not roll flat.",
            image: `${KUBUR_IMG}keranda.jpg`,
          },
          { text: "Several deceased may share one grave when needed.", image: `${KUBUR_IMG}beramai.jpg` },
        ],
      },
      {
        heading: "Filling the grave",
        items: [
          { text: "Best done by men." },
          {
            text: "Those present put in three handfuls of soil, saying with each:",
            ar: ["مِنْهَا خَلَقْنَاكُمْ", "وَفِيهَا نُعِيدُكُمْ", "وَمِنْهَا نُخْرِجُكُمْ تَارَةً أُخْرَىٰ"],
            meaning: "From it We created you, into it We return you, and from it We will bring you out once again.",
          },
          { text: "Fill gently, using a mat or similar to slow the soil so the body is not hurt." },
          { text: "Raise the grave about a hand-span above the ground as a marker." },
          { text: "Keep the top flat; small stones or a nisan as a marker, without excess." },
          {
            text: "Building over a grave on waqf land is haram; on private land it is makruh, and haram if wasteful or for show.",
          },
        ],
      },
      {
        heading: "Talqin",
        items: [
          {
            text: "Sunat after burial (Shafi'i and Hanbali). The reader sits level with the head, with the back to the qiblah.",
          },
          {
            text: "Call the deceased by their mother's name — e.g. Muhammad bin Aminah. If unknown, use Hawa.",
          },
          { text: "Talqin may end with tahlil." },
        ],
      },
      {
        heading: "Manners at the cemetery",
        items: [
          {
            text: "Give salam on entering:",
            ar: "اَلسَّلَامُ عَلَيْكُمْ دَارَ قَوْمٍ مُؤْمِنِيْنَ وَإِنَّا إِنْ شَاءَ اللّٰهُ بِكُمْ لَاحِقُوْنَ",
            meaning: "Peace be upon you, home of believing people. If Allah wills, we will join you.",
          },
          { text: "Recite al-Quran and pray for the deceased and those present." },
          { text: "It is sunat to place fresh green branches and sprinkle water on the grave." },
          { text: "Stay until the burial is finished." },
          { text: "Dress modestly; avoid idle talk and smoking." },
          { text: "Do not sit, lean or step on graves, or hug and kiss gravestones." },
          {
            text: "No prayer on graves except solat jenazah; no mixing between non-mahram men and women.",
          },
          { text: "Superstitious acts — asking the grave for help or worshipping it — are haram." },
        ],
      },
      {
        heading: "Not allowed",
        items: [
          { text: "Wailing over the deceased." },
          { text: "Bringing flower wreaths with the deceased." },
          { text: "Wrapping the gravestone in white cloth or putting an umbrella on the grave." },
          { text: "Lighting lamps outside the house after a death." },
          { text: "Making the deceased 'kiss' three lumps of soil before filling the grave." },
          { text: "Calling the azan as the deceased leaves the house." },
          {
            text: "Fixing set days or counts for Quran and tahlil, or set steps for reading al-Fatihah while carrying.",
          },
          { text: "Using the estate to feed guests at tahlil without the heirs' consent." },
        ],
        note: "A kenduri to give charity and pray for the deceased is allowed any time — it is not tied to particular days.",
      },
    ],
    credit: [
      {
        label: "Title",
        value: "Panduan Pengurusan Pengebumian Jenazah",
        italic: true,
      },
      {
        label: "Foreword by",
        value:
          "Dato' Setia Haji Mohd Tamyes bin Abd Wahid, Dato' Seri Utama Diraja Mufti Selangor",
      },
      { label: "Publisher", value: "Jabatan Mufti Negeri Selangor" },
    ],
  },
];

const GENDERS = [
  { value: "male", label: "Male", special: "Specific to a male deceased" },
  { value: "female", label: "Female", special: "Specific to a female deceased" },
];

const ARABIC_FONT = { fontFamily: "'Amiri', 'Noto Naskh Arabic', serif" };

// A field is either shared, or { male, female } when the wording differs by gender.
const isGendered = (value) =>
  value !== null && typeof value === "object" && !Array.isArray(value);
const forGender = (value, gender) => (isGendered(value) ? value[gender] : value);

function ArabicText({ value }) {
  const lines = Array.isArray(value) ? value : [value];

  return (
    <div
      lang="ar"
      dir="rtl"
      className="mt-2 rounded-xl border border-emerald-100 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 px-4 py-3 text-right text-xl leading-loose text-slate-900 dark:text-slate-100"
      style={ARABIC_FONT}
    >
      {lines.map((line) => (
        <p key={line}>{line}</p>
      ))}
    </div>
  );
}

function GuideItem({ item, gender, index, numbered }) {
  const text = forGender(item.text, gender);
  const ar = forGender(item.ar, gender);
  const meaning = forGender(item.meaning, gender);
  const image = forGender(item.image, gender);
  const differsByGender =
    Boolean(item.only) || [item.text, item.ar, item.meaning].some(isGendered);
  const genderLabel = GENDERS.find((g) => g.value === gender).label;

  return (
    <li className="flex gap-3 py-3">
      {numbered ? (
        <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-[11px] font-bold text-white">
          {index + 1}
        </span>
      ) : (
        <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" aria-hidden="true" />
      )}

      <div className="min-w-0 flex-1">
        {(item.title || differsByGender) && (
          <div className="flex flex-wrap items-center gap-2">
            {item.title && (
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                {translate(item.title)}
              </p>
            )}
            {differsByGender && (
              <span className="rounded-full bg-amber-100 dark:bg-amber-900/40 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                {translate(genderLabel)}
              </span>
            )}
          </div>
        )}
        {text && (
          <p className="mt-0.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            {translate(text)}
          </p>
        )}
        {image && (
          <img
            src={image}
            alt={translate(item.title ?? text)}
            loading="lazy"
            className="mt-2 w-full max-w-xs rounded-xl border border-slate-100 dark:border-slate-700 bg-white object-contain"
          />
        )}
        {ar && <ArabicText value={ar} />}
        {meaning && (
          <p className="mt-1.5 text-xs italic leading-relaxed text-slate-500 dark:text-slate-400">
            “{translate(meaning)}”
          </p>
        )}
      </div>
    </li>
  );
}

export default function BurialGuidance() {
  const [activeTab, setActiveTab] = useState(TABS[0].value);
  const [gender, setGender] = useState(GENDERS[0].value);
  const tabIndex = TABS.findIndex((t) => t.value === activeTab);
  const tab = TABS[tabIndex];
  const genderInfo = GENDERS.find((g) => g.value === gender);
  const pdf = forGender(tab.pdf, gender);
  const credit = forGender(tab.credit, gender);
  const sections = tab.sections.filter((section) => !section.only || section.only === gender);

  const goToTab = (index) => {
    setActiveTab(TABS[index].value);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="min-h-screen pb-10 bg-slate-50 dark:bg-slate-900">
      <BackNavigation title={translate("Funeral Management Guide")} />

      <div className="max-w-2xl mx-auto px-3 space-y-4">
        {/* GENDER — the rites differ only in a few steps; the toggle swaps those in place */}
        <div
          role="radiogroup"
          aria-label={translate("Deceased's gender")}
          className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700 p-1.5 grid grid-cols-2 gap-1.5"
        >
          {GENDERS.map(({ value, label }) => {
            const isActive = gender === value;

            return (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={isActive}
                onClick={() => setGender(value)}
                className={`rounded-xl py-2.5 text-sm font-semibold transition-all ${
                  isActive
                    ? "bg-emerald-600 text-white shadow-sm"
                    : "text-slate-600 dark:text-slate-300 hover:bg-emerald-50 dark:hover:bg-slate-700 hover:text-emerald-700 dark:hover:text-emerald-400"
                }`}
              >
                {translate(label)}
              </button>
            );
          })}
        </div>

        {/* TABS — numbered steps (the rites in order); 2x2 on phones so labels never crowd */}
        <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700 p-2 grid grid-cols-2 sm:grid-cols-4 gap-2">
          {TABS.map(({ value, label }, index) => {
            const isActive = activeTab === value;

            return (
              <button
                key={value}
                type="button"
                aria-pressed={isActive}
                onClick={() => setActiveTab(value)}
                className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-semibold text-left transition-all ${
                  isActive
                    ? "bg-emerald-500 text-white shadow-sm"
                    : "bg-slate-50 dark:bg-slate-700/50 text-slate-600 dark:text-slate-300 hover:bg-emerald-50 dark:hover:bg-slate-700 hover:text-emerald-700 dark:hover:text-emerald-400"
                }`}
              >
                <span
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                    isActive
                      ? "bg-white/25 text-white"
                      : "bg-white dark:bg-slate-800 text-emerald-600 border border-emerald-100 dark:border-slate-600"
                  }`}
                >
                  {index + 1}
                </span>
                <span className="truncate">{translate(label)}</span>
              </button>
            );
          })}
        </div>

        {/* GUIDE */}
        <article className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700 overflow-hidden">
          <header className="px-4 py-3 border-b border-slate-100 dark:border-slate-700">
            <p className="text-[11px] font-semibold uppercase tracking-widest text-emerald-600">
              {tabIndex + 1} · {translate(tab.title)}
            </p>
          </header>

          <div className="p-4 space-y-5">
            {/* What changes for the selected gender */}
            <section className="rounded-xl border border-amber-200 dark:border-amber-800/60 bg-amber-50 dark:bg-amber-950/30 p-4">
              <h2 className="flex items-center gap-2 text-sm font-bold text-amber-800 dark:text-amber-300">
                <Info className="h-4 w-4 shrink-0" aria-hidden="true" />
                {translate(genderInfo.special)}
              </h2>
              <ul className="mt-2 space-y-1.5">
                {tab.special[gender].map((key) => (
                  <li
                    key={key}
                    className="flex gap-2 text-sm leading-relaxed text-amber-900 dark:text-amber-100"
                  >
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" aria-hidden="true" />
                    <span>{translate(key)}</span>
                  </li>
                ))}
              </ul>
            </section>

            {sections.map((section) => {
              const items = section.items.filter((item) => !item.only || item.only === gender);

              return (
                <section key={section.heading}>
                  <h3 className="flex flex-wrap items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    {translate(section.heading)}
                    {section.only && (
                      <span className="rounded-full bg-amber-100 dark:bg-amber-900/40 px-2 py-0.5 text-[10px] font-semibold text-amber-700 dark:text-amber-300">
                        {translate(genderInfo.label)}
                      </span>
                    )}
                  </h3>
                  <ul className="divide-y divide-slate-100 dark:divide-slate-700">
                    {items.map((item, index) => (
                      <GuideItem
                        key={`${forGender(item.title ?? item.text ?? item.ar, gender)}`}
                        item={item}
                        gender={gender}
                        index={index}
                        numbered={section.numbered}
                      />
                    ))}
                  </ul>
                  {section.note && (
                    <p className="mt-1 rounded-lg bg-slate-50 dark:bg-slate-900/40 px-3 py-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                      {translate(section.note)}
                    </p>
                  )}
                </section>
              );
            })}
          </div>
        </article>

        {/* PREVIOUS / NEXT */}
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => goToTab(tabIndex - 1)}
            disabled={tabIndex === 0}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-emerald-200 dark:border-slate-600 bg-white dark:bg-slate-800 py-3 text-sm font-semibold text-emerald-700 dark:text-emerald-400 disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            {translate("Previous")}
          </button>
          <button
            type="button"
            onClick={() => goToTab(tabIndex + 1)}
            disabled={tabIndex === TABS.length - 1}
            className="flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 py-3 text-sm font-semibold text-white disabled:opacity-40"
          >
            {translate("Next")}
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* SOURCE */}
        <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700 px-4 pt-4 pb-3">
          <p className="text-[11px] font-semibold uppercase tracking-widest text-emerald-600">
            {translate("Source")}
          </p>
          <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            {translate(
              "Summarised in our own words from the source below. Open the full PDF for the original text and pictures.",
            )}
          </p>
          <dl className="mt-1 divide-y divide-slate-100 dark:divide-slate-700">
            {credit.map(({ label, value, href, italic }) => (
              <div key={label} className="py-2.5">
                <dt className="text-[10px] font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  {translate(label)}
                </dt>
                <dd
                  className={`mt-0.5 text-sm leading-snug text-slate-700 dark:text-slate-200 ${
                    italic ? "italic" : ""
                  }`}
                >
                  {href ? (
                    <a
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-emerald-600 underline underline-offset-2"
                    >
                      {value}
                    </a>
                  ) : (
                    value
                  )}
                </dd>
              </div>
            ))}
          </dl>
          <a
            href={pdf}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 flex items-center justify-center gap-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 py-3 text-sm font-semibold text-emerald-700 dark:text-emerald-400"
          >
            <ExternalLink className="h-4 w-4" aria-hidden="true" />
            {translate("Open Full PDF")}
          </a>
        </div>

        {/* FOOTER */}
        <p className="text-center text-slate-400 dark:text-slate-500 text-xs pb-2">
          {translate(
            "May the matters of the deceased be eased and their deeds be accepted.",
          )}{" "}
          🤲
        </p>
      </div>
    </div>
  );
}
