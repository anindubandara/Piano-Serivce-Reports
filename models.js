// Piano model suggestions shown while technicians type.
// Technicians can still type any model that isn't listed (older or regional models).
// To add a model: put it in the right list below, e.g. "U1J". Order = order shown when equally good matches.
window.PIANO_MODELS = (() => {
  const yamaha = [
    // ---- Current uprights ----
    'b1', 'b2', 'b3', 'U1', 'U1J', 'U3', 'YUS1', 'YUS3', 'YUS5', 'SU7',
    'SE122', 'SE132', 'P116', 'P121', 'P22', 'M560', 'JU109', 'JX113',
    // Silent / TransAcoustic / Disklavier uprights
    'b1 SC3', 'b2 SC3', 'b3 SC3', 'b1 SH2', 'b2 SH2', 'b3 SH2',
    'U1 SH2', 'U1 SH3', 'U3 SH2', 'U3 SH3', 'YUS1 SH2', 'YUS1 SH3', 'YUS3 SH2', 'YUS3 SH3', 'YUS5 SH2', 'YUS5 SH3', 'SE132 SH2',
    'U1 TA2', 'U1 TA3', 'b1 TA2', 'b1 TA3', 'b3 TA2', 'b3 TA3', 'YUS1 TA2', 'YUS1 TA3',
    'DU1 ENST', 'DYUS5 ENPRO',
    // ---- Older uprights ----
    'U1A', 'U1D', 'U1E', 'U1F', 'U1G', 'U1H', 'U1M', 'U2', 'U2H', 'U3A', 'U3E', 'U3F', 'U3G', 'U3H', 'U3M', 'U5', 'U7',
    'U10A', 'U10BL', 'U30A', 'U30BL', 'U100', 'U300', 'UX', 'UX1', 'UX3', 'UX5', 'UX10', 'UX30', 'UX100', 'UX300',
    'MX100', 'MX101', 'YU1', 'YU3', 'YU11', 'YU33', 'MC301', 'M1', 'LU101', 
    'C108', 'C110', 'C113', 
    // ---- Current grands ----
    'GB1K', 'GC1', 'GC2', 'C1X', 'C2X', 'C3X', 'C5X', 'C6X', 'C7X', 'C3X espressivo', 'C3 Studio',
    'S3X', 'S5X', 'S6X', 'S7X', 'CF4', 'CF6', 'CFX',
    // Silent / TransAcoustic / Disklavier grands
    'GB1K SC3', 'GC1 SH2', 'GC1 SH3', 'C1X SH2', 'C1X SH3', 'C3X SH2', 'C3X SH3', 'GC1 TA2', 'GC1 TA3', 'C1X TA2', 'C1X TA3',
    'DGB1K ENST', 'DGC1 ENST', 'DGC1 ENPRO', 'DC1X ENST', 'DC1X ENPRO', 'DC2X ENST', 'DC2X ENPRO', 'DC3X ENST', 'DC3X ENPRO',
    'DC5X ENPRO', 'DC6X ENPRO', 'DC7X ENPRO', 'DS6X ENPRO', 'DCFX ENPRO',
    // ---- Older grands ----
    'G1', 'G2', 'G3', 'G5', 'G7', 'G1E', 'G2E', 'G3E', 'GA1', 'GA1E', 'GH1', 'GH1B', 'GB1', 'GC1M', 'GC2M',
    'C1', 'C2', 'C3', 'C5', 'C6', 'C7', 'C3E', 'C5E', 'C7E', 
    'S4', 'S4B', 'S6', 'S6B', 'S400E', 'S400B', 
    'CF', 'CFII', 'CFIIS', 'CFIII', 'CFIIIS',
    'DC1', 'DC2', 'DC3', 'DC5', 'DC6', 'DC7', 'DGB1', 'DGC1', 'DS6', 'DCFIIIS',
  ];
  const bosendorfer = ['155', '170VC', '185VC', '200', '214VC', '225', '280VC', '290 Imperial', '120CL', '130CL'];
  return [
    ...yamaha.map(m => ({ brand: 'Yamaha', model: m, label: 'Yamaha ' + m })),
    ...bosendorfer.map(m => ({ brand: 'Bösendorfer', model: m, label: 'Bösendorfer ' + m })),
  ];
})();
