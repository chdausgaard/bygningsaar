// Crops chosen by hand, for the pictures on the page about the features.
// The order of the features is the order in which one sees them, from the roof down.
export const OPPEFRA = ['taget', 'taarn', 'skala', 'murflade', 'baand', 'vinduer', 'karnap', 'altan', 'kvaderpuds', 'sokkel'];
// The name of each form, short enough to stand under its picture: the same word as the clue.
export const FORM = {
  taget: ['Københavnertag', 'Mansardtag', 'Valmtag', 'Fladt tag'],
  taarn: ['Tårn eller spir', 'Frontspids'],
  skala: ['3–4 etager', 'Fem etager', 'Storkarré', 'Åbne blokke'],
  murflade: ['Pudset mur', 'Rød blank mur', 'Gul mur, hvid puds'],
  baand: ['Bånd og pynt', 'Helt glat mur'],
  vinduer: ['Dannebrog', 'Små ruder', 'Seks ruder', 'Tre fag'],
  karnap: ['Over kvaderpuds', 'I blank mur', 'Over støbt sokkel'],
  altan: ['Jernaltan', 'Lukket altan', 'Indeliggende altan'],
  kvaderpuds: ['Kvaderpuds'],
  sokkel: ['Granit og puds', 'Støbt sokkel'],
};
export const EMNE = { skala: 'Højde og karré' };
// Per stage: the photograph that stands in the overview, by its file name, and its crop.
// Each house is built inside the years that stand under it. x, y: the point that matters
// (per cent), z: zoom beyond "cover".
export const TRIN = {
  taget: [['ref_taget_0_3', 60, 62, 1.45], ['ref_taget_1_7', 50, 22, 1.25], ['ref_taget_2_5', 74, 12, 1.2], ['ref_taget_3_2', 55, 50, 1.15]],
  taarn: [['ref_taarn_0_3', 12, 16, 1.3], ['ref_taarn_1_3', 47, 12, 1.3]],
  skala: [['ref_skala_0_1', 53, 60, 1.5], ['ref_skala_1_1', 47, 45, 1.05], ['ref_skala_2_1', 35, 50, 1], ['ref_skala_3_1', 45, 70, 1.05]],
  murflade: [['ref_murflade_0_3', 66, 40, 2], ['ref_murflade_1_3', 32, 38, 2.1], ['ref_murflade_2_2', 45, 60, 1.7]],
  baand: [['ref_baand_0_1', 42, 50, 1], ['ref_baand_1_5', 50, 45, 1.2]],
  vinduer: [['ref_vinduer_0_1', 47, 45, 1.25], ['ref_vinduer_1_6', 50, 30, 1.1], ['ref_vinduer_2_1', 27, 42, 2.1], ['ref_vinduer_3_4', 72, 48, 2]],
  karnap: [['ref_karnap_0_2', 44, 62, 1.5], ['ref_karnap_1_1', 33, 45, 1.3], ['ref_karnap_2_3', 42, 40, 1.35]],
  altan: [['ref_altan_0_5', 50, 42, 1.1], ['ref_altan_1_1', 84, 45, 1.4], ['ref_altan_2_6', 42, 55, 1.5]],
  kvaderpuds: [['ref_kvaderpuds_0_4', 40, 78, 1]],
  sokkel: [['ref_sokkel_0_4', 37, 86, 3.4], ['ref_sokkel_1_5', 40, 75, 1.2]],
};
// The example of a clue: the part of the photograph that is the thing itself.
export const EKSEMPEL = {
  'ref_taarn_0_1.webp': [10, 4, 1.2],
  'ref_taget_1_5.webp': [50, 35, 1.1],
  'ref_taget_2_5.webp': [60, 18, 1.3],
  'ref_altan_0_5.webp': [50, 42, 1.1],
  'ref_altan_2_5.webp': [45, 50, 1.1],
  'ref_kvaderpuds_0_2.webp': [66, 88, 1.35],
  'ref_sokkel_pudset.webp': [40, 100, 1.1],
  'ref_sokkel_0_4.webp': [33, 86, 2.8],
  'ref_sokkel_1_5.webp': [40, 78, 1.2],
  'ref_murflade_1_3.webp': [45, 45, 2],
  'ref_murflade_2_2.webp': [40, 50, 1.9],
};
