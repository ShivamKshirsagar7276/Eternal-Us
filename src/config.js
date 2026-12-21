// ============================================================
//  EVERYTHING YOU MAY WANT TO CUSTOMISE LIVES IN THIS FILE
// ============================================================
const BASE = import.meta.env.BASE_URL

// Background music (replace public/assets/audio/bgm.mp3 or change the path here)
export const MUSIC = { src: BASE + 'assets/audio/bgm.mp3', volume: 0.32 }

// Scene 1
export const EYES_LINE = 'Ek minute... kahi jaycha nahi na? ❤️'

// Scene 2 — exact Marathi apology. Blank line = new paragraph.
export const LETTER = `यार, सॉरी ना मला… 🥺❤️

मला माफ कर ना प्लीज. माझ्याकडून जी चूक झाली, त्याची मला खरंच जाणीव झाली आहे. मला आता realize झालंय की माझ्या वागण्यामुळे तुला किती वाईट वाटलं असेल.

माझा हेतू कधीच तुला दुखावण्याचा नव्हता, पण तरीही माझ्याकडून तुला त्रास झाला, याचं मला खरंच वाईट वाटतंय.

मी तुला promise करतो, पुन्हा असं होणार नाही. माझ्या चुका मला समजल्या आहेत आणि मी त्या सुधारण्याचा मनापासून प्रयत्न करेन.

रागाव ना, ओरड ना, पण प्लीज माझ्यावर नाराज राहू नकोस ना…

मला माफ कर ना यार… ❤️🥺`

// Scene 3
export const FLOWER_LINE = 'काही नाती खूप खास असतात… आणि तू त्यातलीच एक आहेस. ❤️'

// Scene 4 — portraits, shown in this order. The one marked `final: true` must be LAST: it becomes the finale
// (the portrait inside a glowing heart). Files are high-contrast monochrome images made by tools/prepare_portrait.py.
//   prepared: true  -> file is already a cut-out monochrome portrait (recommended)
//   prepared: false -> raw photo, quick in-browser preparation (uses cx,cy,rx,ry = soft oval around the person)
export const PORTRAITS = [
  { src: BASE + 'assets/portraits/wink.jpg',   prepared: true },
  { src: BASE + 'assets/portraits/saree.jpg',  prepared: true },
  // { src: BASE + 'assets/portraits/green.jpg', prepared: true },   // AR-filter stickers hurt this one; enable if you like
  { src: BASE + 'assets/portraits/hoodie.jpg', prepared: true, final: true }
]
export const FINALE = ['And Somehow…', 'She Became My Favourite Creation. ❤️']
