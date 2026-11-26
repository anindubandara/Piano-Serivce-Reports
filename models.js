// Piano catalog built from the official YRMS piano product list (PIANO_PRODUCTS.csv, 26 Nov 2026).
// Technicians type the simple model (e.g. "U1J", "C3X", "GB1K SC3") and choose a color.
// The admin "Download for work system" turns model + finish into the official product code below.
// To change which code is used for a model + finish, add a row on the "Product Codes" tab
// of the Google Sheet (no need to edit this file).
window.PIANO_CATALOG = {
 "models": {
  "C1": {
   "kind": "Grand",
   "finishes": {
    "PAW": "C1 PAW//L.LZ.WITH BENCH",
    "PE": "C1 PE//L.AZ.WITH BENCH",
    "PWH": "C1 PWH//L.AZ.WITH BENCH",
    "PM": "C1 PM//L.AZ.WITH BENCH",
    "SAW": "C1 SAW//L.LZ.WITH BENCH",
    "PBIV": "C1 PBIV//L.AZ.WITH BENCH"
   }
  },
  "C1X": {
   "kind": "Grand",
   "finishes": {
    "PE": "C1 PE//X.LZ.WITH BENCH",
    "PM": "C1 PM//X.LZ.WITH BENCH",
    "PWH": "C1 PWH//X.LZ.WITH BENCH"
   }
  },
  "C1X SH": {
   "kind": "Silent",
   "finishes": {
    "PE": "C1S PE//X.SH.LRP.WITH BENCH"
   }
  },
  "C1X SH3": {
   "kind": "Silent",
   "finishes": {
    "PE": "C1 SH3 PE//X.LR1.WITH BENCH"
   }
  },
  "C2": {
   "kind": "Grand",
   "finishes": {
    "PAW": "C2 PAW//M.LZ.WITH BENCH",
    "PE": "C2 PE//L.AZ.WITH BENCH",
    "PM": "C2 PM//L.AZ.WITH BENCH",
    "PWH": "C2 PWH//L.AZ.WITH BENCH",
    "SAW": "C2 SAW//M.LZ.WITH BENCH",
    "PBIV": "C2 PBIV//M.LZ.WITH BENCH"
   }
  },
  "C2X": {
   "kind": "Grand",
   "finishes": {
    "PE": "C2 PE//X.LZ.WITH BENCH",
    "PM": "C2 PM//X.LZ.WITH BENCH",
    "PWH": "C2 PWH//X.LZ.WITH BENCH",
    "SAW": "C2 SAW//X.LZ.WITH BENCH"
   }
  },
  "C2X SH": {
   "kind": "Silent",
   "finishes": {
    "PE": "C2S PE//X.SH.LRP.WITH BENCH"
   }
  },
  "C3": {
   "kind": "Grand",
   "finishes": {
    "PE": "C3 PE//L.AZ.WITH BENCH",
    "PAW": "C3 PAW//M.LZ.WITH BENCH",
    "PM": "C3 PM//M.LZ.WITH BENCH",
    "SAW": "C3 SAW//M.LZ.WITH BENCH",
    "PWH": "C3 PWH//M.LZ.WITH BENCH"
   }
  },
  "C3X": {
   "kind": "Grand",
   "finishes": {
    "PE": "C3 PE//X.LZ.WITH BENCH",
    "PM": "C3 PM//X.LZ.WITH BENCH",
    "PWH": "C3 PWH//X.LZ.WITH BENCH"
   }
  },
  "C3X SH": {
   "kind": "Silent",
   "finishes": {
    "PE": "C3S PE//X.SH.LRP.WITH BENCH"
   }
  },
  "C3X SH2": {
   "kind": "Silent",
   "finishes": {
    "PE": "C3 SH2 PE//X.LRP.WITH BENCH"
   }
  },
  "C3X SH3": {
   "kind": "Silent",
   "finishes": {
    "PE": "C3 SH3 PE//X.LR1.WITH BENCH"
   }
  },
  "C5": {
   "kind": "Grand",
   "finishes": {
    "PE": "C5 PE//L.AZ.WITH BENCH",
    "PM": "C5 PM//M.LZ.WITH BENCH"
   }
  },
  "C5X": {
   "kind": "Grand",
   "finishes": {
    "PE": "C5 PE//X.LZ.WITH BENCH",
    "PWH": "C5 PWH//X.LZ.WITH BENCH",
    "PM": "C5 PM//X.LZ.WITH BENCH"
   }
  },
  "C6": {
   "kind": "Grand",
   "finishes": {
    "PE": "C6 PE//L.AZ.WITH BENCH"
   }
  },
  "C6X": {
   "kind": "Grand",
   "finishes": {
    "PE": "C6 PE//X.LZ.WITH BENCH",
    "PWH": "C6 PWH//X.LZ.WITH BENCH",
    "PM": "C6 PM//X.LZ.WITH BENCH"
   }
  },
  "C7": {
   "kind": "Grand",
   "finishes": {
    "PE": "C7 PE//L.AZ.WITH BENCH",
    "PWH": "C7 PWH//L.AZ.WITH BENCH",
    "PM": "C7 PM//M.LZ.WITH BENCH"
   }
  },
  "C7X": {
   "kind": "Grand",
   "finishes": {
    "PE": "C7 PE//X.LZ.WITH BENCH",
    "SAW": "C7 SAW//X.LZ.WITH BENCH",
    "PWH": "C7 PWH//X.LZ.WITH BENCH"
   }
  },
  "CF4": {
   "kind": "Grand",
   "finishes": {
    "PE": "CF4 PE//LZ"
   }
  },
  "CF6": {
   "kind": "Grand",
   "finishes": {
    "PE": "CF6 PE//LZ"
   }
  },
  "CFIIIS": {
   "kind": "Grand",
   "finishes": {
    "PE": "CFIIIS PE//A.LZ"
   }
  },
  "CFX": {
   "kind": "Grand",
   "finishes": {
    "PE": "CFX PE//LZ"
   }
  },
  "DA1 M4": {
   "kind": "Disklavier",
   "finishes": {
    "PWH": "DA1M4 PWH//EP",
    "PBIV": "DA1M4 PBIV//EP"
   }
  },
  "DC1A": {
   "kind": "Disklavier",
   "finishes": {
    "PE": "DC1A PE//AP.WITH BENCH",
    "PWH": "DC1A PWH//AP.WITH BENCH",
    "PAW": "DC1A PAW//AP.WITH BENCH"
   }
  },
  "DC1 E3": {
   "kind": "Disklavier",
   "finishes": {
    "PM": "DC1E3 PM//M.LRP.WITH BENCH",
    "PE": "DC1E3 PE//M.LRP.WITH BENCH",
    "PWH": "DC1E3 PWH//M.LRP.WITH BENCH",
    "PAW": "DC1E3 PAW//M.LRP.WITH BENCH"
   }
  },
  "DC1 M4": {
   "kind": "Disklavier",
   "finishes": {
    "PWH": "DC1M4 PWH//M.LRP.WITH BENCH",
    "PM": "DC1M4 PM//M.LRP.WITH BENCH",
    "PAW": "DC1M4 PAW//M.LRP.WITH BENCH",
    "PBIV": "DC1M4 PBIV//M.LRP.WITH BENCH"
   }
  },
  "DC1X E3": {
   "kind": "Disklavier",
   "finishes": {
    "PE": "DC1E3 PE//X.LRP.WITH BENCH",
    "PWH": "DC1E3 PWH//X.LRP.WITH BENCH"
   }
  },
  "DC1X ENST": {
   "kind": "Disklavier",
   "finishes": {
    "PE": "DC1ENST PE//X.LRP.WITH BENCH",
    "PWH": "DC1ENST PWH//X.LRP.WITH BENCH"
   }
  },
  "DC2A": {
   "kind": "Disklavier",
   "finishes": {
    "PE": "DC2A PE//AP. WITH BENCH",
    "PWH": "DC2A PWH//M.AP.WITH BENCH",
    "PAW": "DC2A PAW//AP.WITH BENCH",
    "PM": "DC2A PM//M.AP.WITH BENCH"
   }
  },
  "DC2 E3": {
   "kind": "Disklavier",
   "finishes": {
    "PE": "DC2E3 PE//M.LRP.WITH BENCH",
    "PWH": "DC2E3 PWH//M.LRP.WITH BENCH",
    "PAW": "DC2E3 PAW//M.LRP.WITH BENCH"
   }
  },
  "DC2 M4": {
   "kind": "Disklavier",
   "finishes": {
    "PE": "DC2M4 PE//M.LRP.WITH BENCH",
    "PM": "DC2M4 PM//M.LRP.WITH BENCH",
    "PWH": "DC2M4 PWH//M.LRP.WITH BENCH",
    "PBIV": "DC2M4 PBIV//M.LRP.WITH BENCH"
   }
  },
  "DC2X E3": {
   "kind": "Disklavier",
   "finishes": {
    "PWH": "DC2E3 PWH//X.LRP.WITH BENCH",
    "PE": "DC2E3 PE//X.LRP.WITH BENCH"
   }
  },
  "DC2X ENST": {
   "kind": "Disklavier",
   "finishes": {
    "PWH": "DC2ENST PWH//X.LRP.WITH BENCH",
    "PE": "DC2ENST PE//X.LRP.WITH BENCH"
   }
  },
  "DC3A": {
   "kind": "Disklavier",
   "finishes": {
    "PE": "DC3A PE//AP.WITH BENCH"
   }
  },
  "DC3 E3": {
   "kind": "Disklavier",
   "finishes": {
    "PE": "DC3E3 PE//M.LRP.WITH BENCH",
    "PWH": "DC3E3 PWH//M.LRP.WITH BENCH"
   }
  },
  "DC3 M4": {
   "kind": "Disklavier",
   "finishes": {
    "PWH": "DC3M4 PWH//M.LRP.WITH BENCH",
    "PE": "DC3M4 PE//M.LRP.WITH BENCH"
   }
  },
  "DC3X E3": {
   "kind": "Disklavier",
   "finishes": {
    "PE": "DC3E3 PE//X.LRP.WITH BENCH"
   }
  },
  "DC3X ENPRO": {
   "kind": "Disklavier",
   "finishes": {
    "PWH": "DC3ENPRO PWH//X.LRP.WITH BENCH",
    "PE": "DC3ENPRO PE//X.LRP.WITH BENCH"
   }
  },
  "DC5A": {
   "kind": "Disklavier",
   "finishes": {
    "PE": "DC5A PE//M.AP.WITH BENCH"
   }
  },
  "DC5 E3": {
   "kind": "Disklavier",
   "finishes": {
    "PE": "DC5E3 PE//M.LRP.WITH BENCH"
   }
  },
  "DC5X ENPRO": {
   "kind": "Disklavier",
   "finishes": {
    "PE": "DC5ENPRO PE//X.LRP.WITH BENCH"
   }
  },
  "DC6 E3": {
   "kind": "Disklavier",
   "finishes": {
    "SAW": "DC6E3 SAW//M.LRP.WITH BENCH"
   }
  },
  "DC7A": {
   "kind": "Disklavier",
   "finishes": {
    "PE": "DC7A PE//AP.WITH BENCH"
   }
  },
  "DC7 E3": {
   "kind": "Disklavier",
   "finishes": {
    "PE": "DC7E3 PE//M.LRP.WITH BENCH"
   }
  },
  "DC7X E3PRO": {
   "kind": "Disklavier",
   "finishes": {
    "PE": "DC7E3PRO PE//X.LRP.WITH BENCH",
    "PWH": "DC7E3PRO PWH//X.LRP.WITH BENCH"
   }
  },
  "DC7X ENPRO": {
   "kind": "Disklavier",
   "finishes": {
    "PE": "DC7ENPRO PE//X.LRP.WITH BENCH"
   }
  },
  "DCFIIIS M4PRO": {
   "kind": "Disklavier",
   "finishes": {
    "PE": "DCFIIISM4PRO PE//EP"
   }
  },
  "DGA1": {
   "kind": "Disklavier",
   "finishes": {
    "PE": "DGA1 PE//AP"
   }
  },
  "DGB1": {
   "kind": "Disklavier",
   "finishes": {
    "PM": "DGB1 PM//AP.WITH BENCH",
    "PE": "DGB1 PE//AP.WITH BENCH"
   }
  },
  "DGB1 CD": {
   "kind": "Disklavier",
   "finishes": {
    "PE": "DGB1CD PE//AP.WITH BENCH",
    "PM": "DGB1CD PM//AP.WITH BENCH",
    "PAW": "DGB1CD PAW//LRP.WITH BENCH"
   }
  },
  "DGB1K CD": {
   "kind": "Disklavier",
   "finishes": {
    "PE": "DGB1KCD PE//LRP.WITH BENCH",
    "PM": "DGB1KCD PM//LRP.WITH BENCH"
   }
  },
  "DGB1K E3": {
   "kind": "Disklavier",
   "finishes": {
    "PE": "DGB1KE3 PE//LRP.WITH BENCH",
    "PM": "DGB1KE3 PM//LRP.WITH BENCH",
    "PAW": "DGB1KE3 PAW//LRP.WITH BENCH"
   }
  },
  "DGB1K ENST": {
   "kind": "Disklavier",
   "finishes": {
    "PE": "DGB1KENST PE//LRP.WITH BENCH",
    "PM": "DGB1KENST PM//LRP.WITH BENCH",
    "PAW": "DGB1KENST PAW//LRP.WITH BENCH",
    "PWH": "DGB1KENST PWH//LRP WITH BENCH"
   }
  },
  "DGC1": {
   "kind": "Disklavier",
   "finishes": {
    "PM": "DGC1 PM//AP.WITH BENCH*"
   }
  },
  "DGC1A": {
   "kind": "Disklavier",
   "finishes": {
    "PE": "DGC1A PE//AP. WITH BENCH",
    "PWH": "DGC1A PWH//AP.WITH BENCH",
    "PAW": "DGC1A PAW//AP.WITH BENCH"
   }
  },
  "DGC1B": {
   "kind": "Disklavier",
   "finishes": {
    "PE": "DGC1B PE//AP.WITH BENCH"
   }
  },
  "DGC1 E3": {
   "kind": "Disklavier",
   "finishes": {
    "PE": "DGC1E3 PE//M.LRP.WITH BENCH",
    "PWH": "DGC1E3 PWH//M.LRP.WITH BENCH",
    "PM": "DGC1E3 PM//M.LRP.WITH BENCH",
    "PAW": "DGC1E3 PAW//M.LRP.WITH BENCH"
   }
  },
  "DGC1 ENST": {
   "kind": "Disklavier",
   "finishes": {
    "SAW": "DGC1ENST SAW//M.LRP.WITH BENCH",
    "PE": "DGC1ENST PE//M.LRP.WITH BENCH",
    "PWH": "DGC1ENST PWH//M.LRP.WITH BENCH"
   }
  },
  "DGC1 M4": {
   "kind": "Disklavier",
   "finishes": {
    "PWH": "DGC1M4 PWH//LRP.WITH BENCH",
    "SAW": "DGC1M4 SAW//LRP.WITH BENCH",
    "PE": "DGC1M4 PE//LRP.WITH BENCH",
    "PM": "DGC1M4 PM//LRP.WITH BENCH",
    "PAW": "DGC1M4 PAW//LRP.WITH BENCH",
    "PBIV": "DGC1M4 PBIV//LRP.WITH BENCH"
   }
  },
  "DGC2 E3": {
   "kind": "Disklavier",
   "finishes": {
    "PE": "DGC2E3 PE//LRP.WITH BENCH"
   }
  },
  "DGC2 ENST": {
   "kind": "Disklavier",
   "finishes": {
    "PE": "DGC2ENST PE//LRP.WITH BENCH",
    "PWH": "DGC2ENST PWH//LRP.WITH BENCH"
   }
  },
  "DU1A": {
   "kind": "Disklavier",
   "finishes": {
    "PE": "DU1A PE//AP.WITH BENCH",
    "PWH": "DU1A PWH//LRP.WITH BENCH",
    "SAW": "DU1A SAW//LRP.WITH BENCH",
    "PM": "DU1A PM//LRP.WITH BENCH",
    "OPAW": "DU1A OPAW//LRP.WITH BENCH"
   }
  },
  "DU1 E3": {
   "kind": "Disklavier",
   "finishes": {
    "PE": "DU1E3 PE//LRP.WITH BENCH",
    "PWH": "DU1E3 PWH//LRP.WITH BENCH"
   }
  },
  "DU1 ENST": {
   "kind": "Disklavier",
   "finishes": {
    "PE": "DU1ENST PE//LRP.WITH BENCH"
   }
  },
  "DYUS1 E3": {
   "kind": "Disklavier",
   "finishes": {
    "PE": "DYUS1E3 PE//LRP.WITH BENCH"
   }
  },
  "DYUS1 ENST": {
   "kind": "Disklavier",
   "finishes": {
    "PE": "DYUS1ENST PE//LRP.WITH BENCH"
   }
  },
  "E116T": {
   "kind": "Upright",
   "finishes": {
    "PM": "E116T PM//AZ.WITH BENCH",
    "PDAW": "E116T PDAW//AZ.WITH BENCH",
    "PE": "E116T PE//AZ.WITH BENCH"
   }
  },
  "GB1": {
   "kind": "Grand",
   "finishes": {
    "PAW": "GB1 PAW//AZ.WITH BENCH",
    "PM": "GB1 PM//AZ.WITH BENCH",
    "PE": "GB1 PE//AZ.WITH BENCH"
   }
  },
  "GB1K": {
   "kind": "Grand",
   "finishes": {
    "PE": "GB1K PE//AZ.WITH BENCH",
    "PAW": "GB1K PAW//LZ.WITH BENCH",
    "PM": "GB1K PM//LZ.WITH BENCH",
    "PWH": "GB1K PWH//LZ.WITH BENCH"
   }
  },
  "GB1K SC2": {
   "kind": "Silent",
   "finishes": {
    "PE": "GB1K SC2 PE//LRP.WITH BENCH"
   }
  },
  "GB1K SC3": {
   "kind": "Silent",
   "finishes": {
    "PE": "GB1K SC3 PE//LR2.WITH BENCH",
    "PAW": "GB1K SC3 PAW//LR2.WITH BENCH",
    "PM": "GB1K SC3 PM//LR2.WITH BENCH",
    "PWH": "GB1K SC3 PWH//LR2.WITH BENCH"
   }
  },
  "GB1KFP": {
   "kind": "Grand",
   "finishes": {
    "": "GB1KFP //LZ.WITH BENCH"
   }
  },
  "GB1KG": {
   "kind": "Grand",
   "finishes": {
    "": "GB1KG //LZ.WITH BENCH"
   }
  },
  "GB1KS": {
   "kind": "Silent",
   "finishes": {
    "PE": "GB1KS PE//LP.WITH BENCH",
    "PM": "GB1KS PM//LP.WITH BENCH",
    "PAW": "GB1KS PAW//LP.WITH BENCH"
   }
  },
  "GC1": {
   "kind": "Grand",
   "finishes": {
    "PAW": "GC1 PAW//AZ.WITH BENCH",
    "PE": "GC1 PE//AZ.WITH BENCH",
    "PM": "GC1 PM//AZ.WITH BENCH",
    "PWH": "GC1 PWH//AZ.WITH BENCH",
    "PBIV": "GC1 PBIV//LZ.WITH BENCH",
    "SAW": "GC1 SAW//LZ.WITH BENCH"
   }
  },
  "GC2": {
   "kind": "Grand",
   "finishes": {
    "PE": "GC2 PE//LZ.WITH BENCH",
    "PM": "GC2 PM//LZ.WITH BENCH",
    "PAW": "GC2 PAW//LZ.WITH BENCH",
    "PWH": "GC2 PWH//LZ.WITH BENCH",
    "SAW": "GC2 SAW//LZ.WITH BENCH",
    "PBIV": "GC2 PBIV//LZ.WITH BENCH"
   }
  },
  "GT2": {
   "kind": "GranTouch",
   "finishes": {
    "PE": "GT2 PE//EP",
    "PWH": "GT2 PWH//EP"
   }
  },
  "JU109": {
   "kind": "Upright",
   "finishes": {
    "PE": "JU109 PE//AZ.WITH BENCH",
    "PM": "JU109 PM//AZ.WITH BENCH",
    "PW": "JU109 PW//AZ.WITH BENCH",
    "NBS": "JU109 NBS//LZ.WITH BENCH",
    "OPDW": "JU109 OPDW//LZ.WITH BENCH",
    "SNC": "JU109 SNC//LZ.WITH BENCH",
    "PWH": "JU109 PWH//LZ.WITH BENCH"
   }
  },
  "JU109 SC2": {
   "kind": "Silent",
   "finishes": {
    "PE": "JU109 SC2 PE//LRP.WITH BENCH",
    "PWH": "JU109 SC2 PWH//LRP.WITH BENCH"
   }
  },
  "JU109 SC3": {
   "kind": "Silent",
   "finishes": {
    "PE": "JU109 SC3 PE//LR1.WITH BENCH"
   }
  },
  "JU109 TC3": {
   "kind": "Silent",
   "finishes": {
    "PM": "JU109 TC3 PM//LR1.WITH BENCH",
    "PE": "JU109 TC3 PE//LR2.WITH BENCH",
    "PWH": "JU109 TC3 PWH//LR2.WITH BENCH"
   }
  },
  "JU109-SILENT": {
   "kind": "Silent",
   "finishes": {
    "PE": "JU109-SILENT PE//AP.WITH BENCH",
    "PM": "JU109-SILENT PM//LP.WITH BENCH",
    "PW": "JU109-SILENT PW//LP.WITH BENCH"
   }
  },
  "JX113CP": {
   "kind": "Upright",
   "finishes": {
    "PM": "JX113CP PM//AZ.WITH BENCH"
   }
  },
  "JX113CP-SILENT": {
   "kind": "Silent",
   "finishes": {
    "PM": "JX113CP-SILENT PM//LP.WITH BENCH"
   }
  },
  "JX113T": {
   "kind": "Upright",
   "finishes": {
    "PE": "JX113T PE//AZ.WITH BENCH"
   }
  },
  "JX113T SC2": {
   "kind": "Silent",
   "finishes": {
    "PE": "JX113T SC2 PE//LRP.WITH BENCH"
   }
  },
  "JX113T SC3": {
   "kind": "Silent",
   "finishes": {
    "PE": "JX113T SC3 PE//LR2.WITH BENCH"
   }
  },
  "JX113T-SILENT": {
   "kind": "Silent",
   "finishes": {
    "PE": "JX113T-SILENT PE//AP.WITH BENCH"
   }
  },
  "LU90": {
   "kind": "Upright",
   "finishes": {
    "PW": "LU90 PW//AZ.WITH BENCH",
    "PE": "LU90 PE//AZ.WITH BENCH",
    "PM": "LU90 PM//AZ.WITH BENCH"
   }
  },
  "LU90-SILENT": {
   "kind": "Silent",
   "finishes": {
    "PE": "LU90-SILENT PE//AZ.WITH BENCH"
   }
  },
  "LX113CP": {
   "kind": "Upright",
   "finishes": {
    "PM": "LX113CP PM//AZ.WITH BENCH"
   }
  },
  "LX113T": {
   "kind": "Upright",
   "finishes": {
    "PE": "LX113T PE//AZ.WITH BENCH"
   }
  },
  "LX113T-SILENT": {
   "kind": "Silent",
   "finishes": {
    "PE": "LX113T-SILENT PE//AZ.WITH BENCH"
   }
  },
  "M112": {
   "kind": "Upright",
   "finishes": {
    "PDAW": "M112 PDAW//AZ.WITH BENCH",
    "PE": "M112 PE//AZ.WITH BENCH",
    "PM": "M112 PM//AZ.WITH BENCH"
   }
  },
  "M112T": {
   "kind": "Upright",
   "finishes": {
    "PE": "M112T PE//AZ.WITH BENCH"
   }
  },
  "M112T-SILENT": {
   "kind": "Silent",
   "finishes": {
    "PE": "M112T-SILENT PE//SG.LM.WITH BENCH"
   }
  },
  "M2": {
   "kind": "Upright",
   "finishes": {
    "SBW": "M2 SBW//LZ.WITH BENCH",
    "SM": "M2 SM//LZ.WITH BENCH",
    "SDW": "M2 SDW//LZ.WITH BENCH"
   }
  },
  "M2-SILENT": {
   "kind": "Silent",
   "finishes": {
    "SM": "M2-SILENT SM//LM.WITH BENCH"
   }
  },
  "M20": {
   "kind": "Upright",
   "finishes": {
    "SDC": "M20 SDC//AZ WITH BENCH",
    "SLC": "M20 SLC//AZ  WITH BENCH"
   }
  },
  "M21": {
   "kind": "Upright",
   "finishes": {
    "SM": "M21 SM//AZ.WITH BENCH",
    "SDC": "M21 SDC//AZ.WITH BENCH",
    "SDW": "M21 SDW//AZ.WITH BENCH"
   }
  },
  "M3": {
   "kind": "Upright",
   "finishes": {
    "SBW": "M3 SBW//LZ.WITH BENCH",
    "SM": "M3 SM//LZ.WITH BENCH",
    "SDW": "M3 SDW//LZ.WITH BENCH"
   }
  },
  "M3-SILENT": {
   "kind": "Silent",
   "finishes": {
    "SM": "M3-SILENT SM//LP.WITH BENCH"
   }
  },
  "M30": {
   "kind": "Upright",
   "finishes": {
    "SM": "M30 SM//AZ.WITH BENCH",
    "SDW": "M30 SDW//AZ.WITH BENCH",
    "OAK": "M30 OAK//AZ.WITH BENCH",
    "SBW": "M30 SBW//LZ.WITH BENCH"
   }
  },
  "M5": {
   "kind": "Upright",
   "finishes": {
    "SBW": "M5 SBW//LZ.WITH BENCH",
    "SM": "M5 SM//LZ.WITH BENCH",
    "SDW": "M5 SDW//LZ.WITH BENCH"
   }
  },
  "S3X": {
   "kind": "Grand",
   "finishes": {
    "PE": "S3 PE//X.LZ.WITH BENCH"
   }
  },
  "S4B": {
   "kind": "Grand",
   "finishes": {
    "PE": "S4 PE//B.AZ.WITH BENCH"
   }
  },
  "S4BB": {
   "kind": "Grand",
   "finishes": {
    "PE": "S4 PE//BB.LZ.WITH BENCH"
   }
  },
  "S5X": {
   "kind": "Grand",
   "finishes": {
    "PE": "S5 PE//X.LZ.WITH BENCH"
   }
  },
  "S6B": {
   "kind": "Grand",
   "finishes": {
    "PE": "S6 PE//B.LZ.WITH BENCH"
   }
  },
  "S6BB": {
   "kind": "Grand",
   "finishes": {
    "PE": "S6 PE//BB.LZ.WITH BENCH"
   }
  },
  "S7X": {
   "kind": "Grand",
   "finishes": {
    "PE": "S7 PE//X.LZ.WITH BENCH"
   }
  },
  "T121": {
   "kind": "Upright",
   "finishes": {
    "PE": "T121 PE//J.AZ.WITH BENCH"
   }
  },
  "TF111": {
   "kind": "Upright",
   "finishes": {
    "SW": "TF111 SW//WITH BENCH",
    "SM": "TF111 SM//WITH BENCH"
   }
  },
  "TF113": {
   "kind": "Upright",
   "finishes": {
    "SW": "TF113 SW//WITH BENCH",
    "SM": "TF113 SM//WITH BENCH"
   }
  },
  "TF121": {
   "kind": "Upright",
   "finishes": {
    "SW": "TF121 SW//WITH BENCH",
    "SM": "TF121 SM//WITH BENCH"
   }
  },
  "U1": {
   "kind": "Upright",
   "finishes": {
    "PDAW": "U1 PDAW//Q.AZ.WITH BENCH",
    "PE": "U1 PE//Q.AZ.WITH BENCH",
    "PM": "U1 PM//Q.AZ.WITH BENCH",
    "PWH": "U1 PWH//Q.LZ.WITH BENCH"
   }
  },
  "U1 SH2": {
   "kind": "Silent",
   "finishes": {
    "PE": "U1 SH2 PE//LRP.WITH BENCH"
   }
  },
  "U1 SH3": {
   "kind": "Silent",
   "finishes": {
    "PE": "U1 SH3 PE//LR2.WITH BENCH"
   }
  },
  "U1 TA3": {
   "kind": "Silent",
   "finishes": {
    "PE": "U1 TA3 PE//LR2.WITH BENCH"
   }
  },
  "U1-SILENT": {
   "kind": "Silent",
   "finishes": {
    "PE": "U1-SILENT PE//AP.WITH BENCH",
    "PWH": "U1-SILENT PWH//SH.LP.WITH BENCH"
   }
  },
  "U10F": {
   "kind": "Upright",
   "finishes": {
    "SDW": "U10F SDW//AZ WITH BENCH",
    "SDC": "U10F SDC//AZ WITH BENCH",
    "SLC": "U10F SLC//AZ WITH BENCH",
    "SM": "U10F SM//LZ.WITH BENCH",
    "SBW": "U10F SBW//LZ.WITH BENCH"
   }
  },
  "U10H": {
   "kind": "Upright",
   "finishes": {
    "SDW": "U10H SDW//AZ WITH BENCH",
    "SDC": "U10H SDC//AZ WITH BENCH",
    "SM": "U10H SM//AZ WITH BENCH",
    "SBW": "U10H SBW//LZ.WITH BENCH"
   }
  },
  "U1J": {
   "kind": "Upright",
   "finishes": {
    "PE": "U1J PE//AZ WITH BENCH",
    "PM": "U1J PM//AZ WITH BENCH",
    "PWHC": "U1J PWHC//LZ.WITH BENCH",
    "PEC": "U1J PEC//LZ.WITH BENCH"
   }
  },
  "U1J SC2": {
   "kind": "Silent",
   "finishes": {
    "PE": "U1J SC2 PE//LRP.WITH BENCH",
    "PWHC": "U1J SC2 PWHC//LRP.WITH BENCH"
   }
  },
  "U1J SC3": {
   "kind": "Silent",
   "finishes": {
    "PE": "U1J SC3 PE//LR2.WITH BENCH"
   }
  },
  "U1J TC3": {
   "kind": "Silent",
   "finishes": {
    "PE": "U1J TC3 PE//LR2.WITH BENCH",
    "PEC": "U1J TC3 PEC//LR2.WITH BENCH",
    "PWHC": "U1J TC3 PWHC//LR2.WITH BENCH"
   }
  },
  "U1J-SILENT": {
   "kind": "Silent",
   "finishes": {
    "PE": "U1J-SILENT PE//AZ.WITH BENCH"
   }
  },
  "U1JCP": {
   "kind": "Upright",
   "finishes": {
    "SDW": "U1JCP SDW//LZ.WITH BENCH"
   }
  },
  "U3": {
   "kind": "Upright",
   "finishes": {
    "PE": "U3 PE//Q.AZ.WITH BENCH",
    "PM": "U3 PM//Q.LZ.WITH BENCH",
    "PDAW": "U3 PDAW//Q.LZ.WITH BENCH",
    "PWH": "U3 PWH//Q.LZ.WITH BENCH"
   }
  },
  "U3 SH3": {
   "kind": "Silent",
   "finishes": {
    "PE": "U3 SH3 PE//LR2.WITH BENCH"
   }
  },
  "U5": {
   "kind": "Upright",
   "finishes": {
    "PE": "U5 PE//Q.AZ.WITH BENCH"
   }
  },
  "YUS1": {
   "kind": "Upright",
   "finishes": {
    "PDAW": "YUS1 PDAW//AZ.WITH BENCH",
    "PE": "YUS1 PE//AZ.WITH BENCH",
    "PM": "YUS1 PM//AZ.WITH BENCH",
    "PWH": "YUS1 PWH//LZ.WITH BENCH"
   }
  },
  "YUS1 SH3": {
   "kind": "Silent",
   "finishes": {
    "PE": "YUS1 SH3 PE//LR2.WITH BENCH"
   }
  },
  "YUS1 TA3": {
   "kind": "Silent",
   "finishes": {
    "PE": "YUS1 TA3 PE//LR2. WITH BENCH"
   }
  },
  "YUS3": {
   "kind": "Upright",
   "finishes": {
    "PE": "YUS3 PE//AZ.WITH BENCH",
    "PM": "YUS3 PM//LZ.WITH BENCH"
   }
  },
  "YUS3 SH3": {
   "kind": "Silent",
   "finishes": {
    "PE": "YUS3 SH3 PE//LR2.WITH BENCH"
   }
  },
  "YUS5": {
   "kind": "Upright",
   "finishes": {
    "PE": "YUS5 PE//AZ.WITH BENCH"
   }
  },
  "YUS5 SH3": {
   "kind": "Silent",
   "finishes": {
    "PE": "YUS5 SH3 PE//LR2.WITH BENCH"
   }
  },
  "YUS5 TA3": {
   "kind": "Silent",
   "finishes": {
    "PE": "YUS5 TA3 PE//LR2. WITH BENCH"
   }
  }
 },
 "codes": [
  "C1 PAW//L.AZ",
  "C1 PE//L.AZ",
  "C2 PAW//L.AZ",
  "C2 PE//L.AZ",
  "C5 PE//L.AZ",
  "CFIIIS PE//A.UM",
  "CFIIIS PE//A.LZ",
  "DC1A PE//AP",
  "DC2A PE//AH",
  "DC2A PWH//AP",
  "DGA1 PE//AP",
  "E116T PM//AZ",
  "GT2 PE//EP",
  "GT2 PWH//EP",
  "LU90 PW//AZ.WITH BENCH",
  "LX113CP PM//AZ.WITH BENCH",
  "LX113T PE//AZ.WITH BENCH",
  "LU90 PE//AZ.WITH BENCH",
  "LU90 PM//AZ.WITH BENCH",
  "DC3A PE//LCP",
  "DC1A PWH//LCP",
  "GC1 PAW//AZ",
  "GC1 PE//AZ",
  "GC1 PM//AZ",
  "GC1 PWH//AZ",
  "M20 SDC//AZ WITH BENCH",
  "M20 SLC//AZ  WITH BENCH",
  "DGC1A PE//AP",
  "GC1 PBIV//EZ",
  "GC1 SAW//EZ",
  "C3 PE//L.AZ",
  "DGC1A PWH//LCP",
  "C1 PWH//L.AZ",
  "C1 PM//L.AZ",
  "U1J PE//AZ WITH BENCH",
  "U1J PE//LZ WITH BENCH",
  "U1J PM//AZ WITH BENCH",
  "U1J PM//LZ WITH BENCH",
  "U10H SDW//AZ WITH BENCH",
  "U10H SDW//LZ WITH BENCH",
  "U10H SDC//AZ WITH BENCH",
  "U10H SDC//LZ WITH BENCH",
  "U10H SM//AZ WITH BENCH",
  "U10H SM//LZ WITH BENCH",
  "U10F SDW//AZ WITH BENCH",
  "U10F SDW//LZ WITH BENCH",
  "U10F SDC//AZ WITH BENCH",
  "U10F SDC//LZ WITH BENCH",
  "U10F SLC//AZ WITH BENCH",
  "C1 SAW//L.AZ",
  "DA1M4 PWH//EP",
  "DGC1M4 PWH//EP",
  "DGC1M4 SAW//EP",
  "DC3M4 PWH//EP",
  "DCFIIISM4PRO PE//EP",
  "GB1 PAW//AZ.WITH BENCH",
  "GB1 PM//AZ.WITH BENCH",
  "GB1 PE//AZ.WITH BENCH",
  "GB1 PAW//LZ.WITH BENCH",
  "GB1 PM//LZ.WITH BENCH",
  "GB1 PE//LZ.WITH BENCH",
  "DGB1 PM//AP.WITH BENCH",
  "DGB1 PE//AP.WITH BENCH",
  "LU90-SILENT PE//AZ.WITH BENCH",
  "LX113T-SILENT PE//AZ.WITH BENCH",
  "U1J-SILENT PE//AZ.WITH BENCH",
  "M21 SM//AZ.WITH BENCH",
  "M21 SDC//AZ.WITH BENCH",
  "M21 SDW//AZ.WITH BENCH",
  "M21 SM//LZ.WITH BENCH",
  "M21 SDC//LZ.WITH BENCH",
  "M21 SDW//LZ WITH BENCH",
  "U1J-SILENT PE//LZ.WITH BENCH",
  "E116T PDAW//AZ.WITH BENCH",
  "E116T PE//AZ.WITH BENCH",
  "E116T PM//AZ.WITH BENCH",
  "E116T PE//LZ.WITH BENCH",
  "M112 PDAW//AZ.WITH BENCH",
  "M112 PE//AZ.WITH BENCH",
  "M112 PM//AZ.WITH BENCH",
  "M112 PE//LZ.WITH BENCH",
  "M112 PDAW//LZ.WITH BENCH",
  "M112 PM//LZ.WITH BENCH",
  "M112T PE//AZ.WITH BENCH",
  "M112T PE//LZ.WITH BENCH",
  "U1 PDAW//Q.AZ.WITH BENCH",
  "U1 PE//Q.AZ.WITH BENCH",
  "U1 PM//Q.AZ.WITH BENCH",
  "U3 PE//Q.AZ.WITH BENCH",
  "U5 PE//Q.AZ.WITH BENCH",
  "DU1A PE//AP.WITH BENCH",
  "U1-SILENT PE//AP.WITH BENCH",
  "U1 PDAW//Q.LZ.WITH BENCH",
  "U1 PE//Q.LZ.WITH BENCH",
  "U1 PM//Q.LZ.WITH BENCH",
  "U1 PWH//Q.LZ.WITH BENCH",
  "U3 PE//Q.LZ.WITH BENCH",
  "U3 PM//Q.LZ.WITH BENCH",
  "U3 PDAW//Q.LZ.WITH BENCH",
  "T121 PE//J.AZ.WITH BENCH",
  "T121 PE//J.LZ.WITH BENCH",
  "M30 SM//LZ.WITH BENCH",
  "M30 SDW//LZ.WITH BENCH",
  "M30 OAK//LZ.WITH BENCH",
  "M30 SM//AZ.WITH BENCH",
  "M30 SDW//AZ.WITH BENCH",
  "M30 OAK//AZ.WITH BENCH",
  "DGB1CD PE//AP.WITH BENCH",
  "YUS1 PDAW//LZ.WITH BENCH",
  "YUS1 PE//LZ.WITH BENCH",
  "YUS1 PM//LZ.WITH BENCH",
  "YUS1 PWH//LZ.WITH BENCH",
  "YUS1 PDAW//AZ.WITH BENCH",
  "YUS1 PE//AZ.WITH BENCH",
  "YUS1 PM//AZ.WITH BENCH",
  "YUS3 PE//LZ.WITH BENCH",
  "YUS3 PM//LZ.WITH BENCH",
  "YUS3 PE//AZ.WITH BENCH",
  "YUS5 PE//LZ.WITH BENCH",
  "YUS5 PE//AZ.WITH BENCH",
  "DGB1CD PM//AP.WITH BENCH",
  "C1 PBIV//L.AZ.WITH BENCH",
  "C1 PE//L.AZ.WITH BENCH",
  "C1 PWH//L.AZ.WITH BENCH",
  "C1 PAW//L.LZ.WITH BENCH",
  "C1 PE//L.LZ.WITH BENCH",
  "C1 PM//L.LZ.WITH BENCH",
  "C1 SAW//L.LZ.WITH BENCH",
  "C2 PE//L.AZ.WITH BENCH",
  "C2 PM//L.AZ.WITH BENCH",
  "C2 PWH//L.AZ.WITH BENCH",
  "C2 PE//L.LZ.WITH BENCH",
  "C2 PM//L.LZ.WITH BENCH",
  "C3 PE//L.AZ.WITH BENCH",
  "C3 PE//L.LZ.WITH BENCH",
  "C5 PE//L.AZ.WITH BENCH",
  "C5 PE//L.LZ.WITH BENCH",
  "C6 PE//L.AZ.WITH BENCH",
  "C6 PE//L.LZ.WITH BENCH",
  "C7 PE//L.AZ.WITH BENCH",
  "C7 PWH//L.AZ.WITH BENCH",
  "C7 PE//L.LZ.WITH BENCH",
  "GC1 PAW//AZ.WITH BENCH",
  "GC1 PE//AZ.WITH BENCH",
  "GC1 PM//AZ.WITH BENCH",
  "GC1 PWH//AZ.WITH BENCH",
  "GC1 PAW//LZ.WITH BENCH",
  "GC1 PBIV//LZ.WITH BENCH",
  "GC1 PE//LZ.WITH BENCH",
  "GC1 PM//LZ.WITH BENCH",
  "GC1 PWH//LZ.WITH BENCH",
  "GC1 SAW//LZ.WITH BENCH",
  "S4 PE//B.AZ.WITH BENCH",
  "S4 PE//B.LZ.WITH BENCH",
  "S6 PE//B.LZ.WITH BENCH",
  "DC1A PE//AP.WITH BENCH",
  "DC2A PE//AP. WITH BENCH",
  "DC3A PE//AP.WITH BENCH",
  "DGC1A PE//AP. WITH BENCH",
  "C1 PWH//L.LZ.WITH BENCH",
  "DC7A PE//AP.WITH BENCH",
  "C1 PM//L.AZ.WITH BENCH",
  "DC1A PAW//AP.WITH BENCH",
  "DC1A PWH//AP.WITH BENCH",
  "DC2A PAW//AP.WITH BENCH",
  "DGC1A PAW//AP.WITH BENCH",
  "DGC1A PWH//AP.WITH BENCH",
  "GC1 PM//AZ. WITH BENCH*",
  "GC1 PWH//AZ. WITH BENCH*",
  "C1 PWH//L, AZ WITH BENCH*",
  "C2 PWH//L, AZ WITH BENCH*",
  "C7 PE//L.LZ.WITH BENCH*",
  "C1 PBIV//L.AZ.WITH BENCH*",
  "S6 PE//B.AZ.WITH BENCH*",
  "DGC1 PM//AP.WITH BENCH*",
  "C1 PE//M.LZ.WITH BENCH",
  "C1 PE //M.LZ.WITH BENCH",
  "DC1E3 PM //M.LRP.WITH BENCH",
  "CFX PE//LZ",
  "U1 SH2 PE//LRP.WITH BENCH",
  "C3 SH2 PE//X.LRP.WITH BENCH",
  "JU109 SC2 PE//LRP.WITH BENCH",
  "U1J SC2 PE//LRP.WITH BENCH",
  "JX113T SC2 PE//LRP.WITH BENCH",
  "GB1K SC2 PE//LRP.WITH BENCH",
  "JU109 SC2 PWH//LRP.WITH BENCH",
  "U1J SC2 PWHC//LRP.WITH BENCH",
  "DC3ENPRO PWH//X.LRP.WITH BENCH",
  "CFX PE//22.LZ",
  "DC2ENST PWH//X.LRP.WITH BENCH",
  "DGC1ENST SAW//M.LRP.WITH BENCH",
  "U1 SH3 PE//LR2.WITH BENCH",
  "U3 SH3 PE//LR2.WITH BENCH",
  "YUS1 SH3 PE//LR2.WITH BENCH",
  "YUS3 SH3 PE//LR2.WITH BENCH",
  "YUS5 SH3 PE//LR2.WITH BENCH",
  "U1 TA3 PE//LR2.WITH BENCH",
  "YUS1 TA3 PE//LR2. WITH BENCH",
  "YUS5 TA3 PE//LR2. WITH BENCH",
  "C1 SH3 PE//X.LR1.WITH BENCH",
  "C3 SH3 PE//X.LR1.WITH BENCH",
  "C1 SH3 PE//X.LR2.WITH BENCH",
  "C3 SH3 PE//X.LR2.WITH BENCH",
  "JU109 SC3 PE//LR1.WITH BENCH",
  "JU109 SC3 PE//LR2.WITH BENCH",
  "JX113T SC3 PE//LR2.WITH BENCH",
  "U1J SC3 PE//LR2.WITH BENCH",
  "JU109 TC3 PM//LR1.WITH BENCH",
  "JU109 TC3 PE//LR2.WITH BENCH",
  "JU109 TC3 PWH//LR2.WITH BENCH",
  "U1J TC3 PE//LR2.WITH BENCH",
  "U1J TC3 PEC//LR2.WITH BENCH",
  "U1J TC3 PWHC//LR2.WITH BENCH",
  "GB1K SC3 PE//LR2.WITH BENCH",
  "GB1K SC3 PAW//LR2.WITH BENCH",
  "GB1K SC3 PM//LR2.WITH BENCH",
  "GB1K SC3 PWH//LR2.WITH BENCH",
  "JU109 PE//AZ.WITH BENCH",
  "JU109 PE//LZ.WITH BENCH",
  "JU109 PM//AZ.WITH BENCH",
  "JU109 PM//LZ.WITH BENCH",
  "JU109 PW//AZ.WITH BENCH",
  "JU109 PW//LZ.WITH BENCH",
  "JX113T PE//AZ.WITH BENCH",
  "JX113T PE//LZ.WITH BENCH",
  "JX113CP PM//AZ.WITH BENCH",
  "JX113CP PM//LZ.WITH BENCH",
  "JU109-SILENT PE//AP.WITH BENCH",
  "JX113T-SILENT PE//AP.WITH BENCH",
  "JU109-SILENT PE//LP.WITH BENCH",
  "JU109-SILENT PM//LP.WITH BENCH",
  "JU109-SILENT PW//LP.WITH BENCH",
  "JX113T-SILENT PE//LP.WITH BENCH",
  "JX113CP-SILENT PM//LP.WITH BENCH",
  "TF111 SW//WITH BENCH",
  "TF113 SW//WITH BENCH",
  "TF121 SW//WITH BENCH",
  "TF111 SM//WITH BENCH",
  "TF113 SM//WITH BENCH",
  "TF121 SM//WITH BENCH",
  "DA1M4 PBIV//EP",
  "C7 PE//M.LZ",
  "DC1M4 PWH//M.EP",
  "C1 PAW//M.LZ.WITH BENCH",
  "C1 PBIV//M.AZ.WITH BENCH",
  "C1 PM//M.LZ.WITH BENCH",
  "C1 PWH//M.LZ.WITH BENCH",
  "C1 SAW//M.LZ.WITH BENCH",
  "C2 PAW//M.LZ.WITH BENCH",
  "C2 PE//M.LZ.WITH BENCH",
  "C2 PM//M.LZ.WITH BENCH",
  "C2 PWH//M.LZ.WITH BENCH",
  "C2 SAW//M.LZ.WITH BENCH",
  "C3 PAW//M.LZ.WITH BENCH",
  "C3 PE//M.LZ.WITH BENCH",
  "C3 PM//M.LZ.WITH BENCH",
  "C3 SAW//M.LZ.WITH BENCH",
  "C5 PE//M.LZ.WITH BENCH",
  "C6 PE//M.LZ.WITH BENCH",
  "C7 PE//M.LZ.WITH BENCH",
  "C7 PM//M.LZ.WITH BENCH",
  "C7 PWH//M.LZ.WITH BENCH",
  "DC1A PAW//M.AP.WITH BENCH",
  "DC1A PE//M.AP.WITH BENCH",
  "DC1A PWH//M.AP.WITH BENCH",
  "DC2A PAW//M.AP.WITH BENCH",
  "DC2A PE//M.AP.WITH BENCH",
  "DC2A PWH//M.AP.WITH BENCH",
  "DC3A PE//M.AP.WITH BENCH",
  "DC5A PE//M.AP.WITH BENCH",
  "DC7A PE//M.AP.WITH BENCH",
  "M112T-SILENT PE//SG.LM.WITH BENCH",
  "U1-SILENT PE//SG.LM.WITH BENCH",
  "U1-SILENT PE//SG.AP.WITH BENCH",
  "S4 PE//BB.LZ.WITH BENCH",
  "S4 PE//BB.LZ",
  "S6 PE//BB.LZ.WITH BENCH",
  "DGC1B PE//AP.WITH BENCH",
  "DU1A PWH//LRP.WITH BENCH",
  "DU1A SAW//LRP.WITH BENCH",
  "DGC1M4 PE//LRP.WITH BENCH",
  "DGC1M4 PM//LRP.WITH BENCH",
  "DGC1M4 PAW//LRP.WITH BENCH",
  "DGC1M4 PWH//LRP.WITH BENCH",
  "DGC1M4 SAW//LRP.WITH BENCH",
  "DGC1M4 PBIV//LRP.WITH BENCH",
  "DC1M4 PM//M.LRP.WITH BENCH",
  "DC1M4 PAW//M.LRP.WITH BENCH",
  "DC1M4 PWH//M.LRP.WITH BENCH",
  "DC1M4 PBIV//M.LRP.WITH BENCH",
  "DC2M4 PE//M.LRP.WITH BENCH",
  "DC2M4 PM//M.LRP.WITH BENCH",
  "DC2M4 PWH//M.LRP.WITH BENCH",
  "DC2M4 PBIV//M.LRP.WITH BENCH",
  "DC3M4 PE//M.LRP.WITH BENCH",
  "DC3M4 PWH//M.LRP.WITH BENCH",
  "DGB1CD PE//LRP.WITH BENCH",
  "DGB1CD PM//LRP.WITH BENCH",
  "DGB1CD PAW//LRP.WITH BENCH",
  "C1 PBIV//M.LZ.WITH BENCH",
  "C2 PBIV//M.LZ.WITH BENCH",
  "C3 PWH//M.LZ.WITH BENCH",
  "C5 PM//M.LZ.WITH BENCH",
  "JU109 NBS//LZ.WITH BENCH",
  "JU109 OPDW//LZ.WITH BENCH",
  "JU109 SNC//LZ.WITH BENCH",
  "U3 PWH//Q.LZ.WITH BENCH",
  "E116T PDAW//LZ.WITH BENCH",
  "DU1A PE//LRP.WITH BENCH",
  "DU1A PM//LRP.WITH BENCH",
  "DU1A OPAW//LRP.WITH BENCH",
  "DC2A PM//M.AP.WITH BENCH",
  "M2-SILENT SM//LM.WITH BENCH",
  "M2 SBW//LZ.WITH BENCH",
  "M2 SM//LZ.WITH BENCH",
  "M2 SDW//LZ.WITH BENCH",
  "M30 SBW//LZ.WITH BENCH",
  "U10H SBW//LZ.WITH BENCH",
  "U10F SM//LZ.WITH BENCH",
  "U10F SBW//LZ.WITH BENCH",
  "JU109 PWH//LZ.WITH BENCH",
  "M3 SBW//LZ.WITH BENCH",
  "M3 SM//LZ.WITH BENCH",
  "M3 SDW//LZ.WITH BENCH",
  "GC1 PE//M.LZ.WITH BENCH",
  "GC1 PM//M.LZ.WITH BENCH",
  "GC1 PAW//M.LZ.WITH BENCH",
  "GC1 PWH//M.LZ.WITH BENCH",
  "GC1 SAW//M.LZ.WITH BENCH",
  "GC1 PBIV//M.LZ.WITH BENCH",
  "GC2 PE//LZ.WITH BENCH",
  "GC2 PM//LZ.WITH BENCH",
  "GC2 PAW//LZ.WITH BENCH",
  "GC2 PWH//LZ.WITH BENCH",
  "GC2 SAW//LZ.WITH BENCH",
  "GC2 PBIV//LZ.WITH BENCH",
  "DGC1B PE//M.AP.WITH BENCH",
  "U1J-SILENT PE//SD.LP.WITH BENCH",
  "GB1K PE//AZ.WITH BENCH",
  "GB1K PAW//LZ.WITH BENCH",
  "GB1K PM//LZ.WITH BENCH",
  "GB1K PE//LZ.WITH BENCH",
  "GB1KFP //LZ.WITH BENCH",
  "GB1KG //LZ.WITH BENCH",
  "DGB1KCD PE//LRP.WITH BENCH",
  "DGB1KCD PM//LRP.WITH BENCH",
  "DGC1E3 PE//M.EP",
  "DC2E3 PE//M.LRP.WITH BENCH",
  "DC2E3 PWH//M.LRP.WITH BENCH",
  "DC2E3 PAW//M.LRP.WITH BENCH",
  "DC1E3 PE//M.LRP.WITH BENCH",
  "DC1E3 PWH//M.LRP.WITH BENCH",
  "DC1E3 PM//M.LRP.WITH BENCH",
  "DC1E3 PAW//M.LRP.WITH BENCH",
  "DGC2E3 PE//LRP.WITH BENCH",
  "DGC1E3 PE//M.LRP.WITH BENCH",
  "DGC1E3 PWH//M.LRP.WITH BENCH",
  "DGC1E3 PM//M.LRP.WITH BENCH",
  "DGC1E3 PAW//M.LRP.WITH BENCH",
  "DGB1KE3 PE//LRP.WITH BENCH",
  "DGB1KE3 PM//LRP.WITH BENCH",
  "DGB1KE3 PAW//LRP.WITH BENCH",
  "DU1E3 PE//LRP.WITH BENCH",
  "DU1E3 PWH//LRP.WITH BENCH",
  "DYUS1E3 PE//LRP.WITH BENCH",
  "DC7E3 PE//M.LRP.WITH BENCH",
  "DC5E3 PE//M.LRP.WITH BENCH",
  "DC3E3 PE//M.LRP.WITH BENCH",
  "M3-SILENT SM//LP.WITH BENCH",
  "GB1KS PE//LP.WITH BENCH",
  "GB1KS PM//LP.WITH BENCH",
  "GB1KS PAW//LP.WITH BENCH",
  "DC3E3 PWH//M.LRP.WITH BENCH",
  "CF6 PE//LZ",
  "CF4 PE//LZ",
  "U1J PWHC//LZ.WITH BENCH",
  "U1JCP SDW//LZ.WITH BENCH",
  "DC6E3 SAW//M.LRP.WITH BENCH",
  "M5 SBW//LZ.WITH BENCH",
  "M5 SM//LZ.WITH BENCH",
  "M5 SDW//LZ.WITH BENCH",
  "C1 PE//X.LZ.WITH BENCH",
  "C1 PM//X.LZ.WITH BENCH",
  "C1 PWH//X.LZ.WITH BENCH",
  "C2 PE//X.LZ.WITH BENCH",
  "C2 PM//X.LZ.WITH BENCH",
  "C2 PWH//X.LZ.WITH BENCH",
  "C3 PE//X.LZ.WITH BENCH",
  "C3 PM//X.LZ.WITH BENCH",
  "C3 PWH//X.LZ.WITH BENCH",
  "C5 PE//X.LZ.WITH BENCH",
  "C6 PE//X.LZ.WITH BENCH",
  "C7 PE//X.LZ.WITH BENCH",
  "DC1E3 PE//X.LRP.WITH BENCH",
  "DC1E3 PWH//X.LRP.WITH BENCH",
  "DC2E3 PWH//X.LRP.WITH BENCH",
  "DC3E3 PE//X.LRP.WITH BENCH",
  "DC7E3PRO PE//X.LRP.WITH BENCH",
  "DC2E3 PE//X.LRP.WITH BENCH",
  "GB1KS PE//SG2.LP.WITH BENCH",
  "U1-SILENT PE//SH.LP.WITH BENCH",
  "JU109-SILENT PE//SG2.LP.WITH BENCH",
  "JX113T-SILENT PE/SG2.LP.WITH BENCH",
  "U1J-SILENT PE//SG2.LP.WITH BENCH",
  "C5 PWH//X.LZ.WITH BENCH",
  "C6 PWH//X.LZ.WITH BENCH",
  "U1J-SILENT PE//SG2.EP",
  "U1J PEC//LZ.WITH BENCH",
  "C5 PM//X.LZ.WITH BENCH",
  "C6 PM//X.LZ.WITH BENCH",
  "C7 SAW//X.LZ.WITH BENCH",
  "DC7E3PRO PWH//X.LRP.WITH BENCH",
  "GB1K PWH//LZ.WITH BENCH",
  "U1-SILENT PWH//SH.LP.WITH BENCH",
  "C2 SAW//X.LZ.WITH BENCH",
  "C7 PWH//X.LZ.WITH BENCH",
  "C1S PE//X.SH.LRP.WITH BENCH",
  "C3S PE//X.SH.LRP.WITH BENCH",
  "C2S PE//X.SH.LRP.WITH BENCH",
  "DGB1KENST PE//LRP.WITH BENCH",
  "DC1ENST PE//X.LRP.WITH BENCH",
  "DC2ENST PE//X.LRP.WITH BENCH",
  "DC3ENPRO PE//X.LRP.WITH BENCH",
  "DC5ENPRO PE//X.LRP.WITH BENCH",
  "DC7ENPRO PE//X.LRP.WITH BENCH",
  "DGC1ENST PE//M.LRP.WITH BENCH",
  "DGC2ENST PE//LRP.WITH BENCH",
  "DU1ENST PE//LRP.WITH BENCH",
  "DYUS1ENST PE//LRP.WITH BENCH",
  "DGC1ENST PWH//M.LRP.WITH BENCH",
  "DGB1KENST PM//LRP.WITH BENCH",
  "DGB1KENST PAW//LRP.WITH BENCH",
  "S7 PE//X.LZ.WITH BENCH",
  "S3 PE//X.LZ.WITH BENCH",
  "S5 PE//X.LZ.WITH BENCH",
  "DGB1KENST PWH//LRP WITH BENCH",
  "DC1ENST PWH//X.LRP.WITH BENCH",
  "DGC2ENST PWH//LRP.WITH BENCH"
 ],
 "finishLabels": {
  "PE": "Polished Ebony",
  "PEC": "Polished Ebony with Chrome",
  "PWH": "Polished White",
  "PWHC": "Polished White with Chrome",
  "PM": "Polished Mahogany",
  "PAW": "Polished American Walnut",
  "PDAW": "Polished Dark American Walnut",
  "PBIV": "Polished Ivory",
  "PW": "Polished Walnut",
  "SAW": "Satin American Walnut",
  "SM": "Satin Mahogany",
  "SDW": "Satin Dark Walnut",
  "SDC": "Satin Dark Cherry",
  "SLC": "Satin Light Cherry",
  "OAK": "Oak",
  "OPAW": "Open-pore American Walnut",
  "OPDW": "Open-pore Dark Walnut",
  "SBW": "",
  "SW": "",
  "SNC": "",
  "NBS": ""
 }
};
