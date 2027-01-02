// The clues: one fixed text for each kind the quiz can show (18 from the register's data,
// plus the kinds of balcony that are seen on the photographs). They describe what one sees
// and nothing else: no years, no style or period names, no "early" or "late". Colours are
// left out where the feature comes in many. `foto` is the example, chosen by eye.
// Key: trait/stage/label as app/logic.js gives them, balconies by kind. One name is one key:
// karnap and the two kinds of wall gather what logic.js splits by the style of the house.
const KARNAP = 'Et stykke af facaden med vinduer, der stikker ud over fortovet fra 1. sal og op. Den kan være rund, kantet eller flad.';
const BLANK = 'Murstenene er synlige med fuger imellem. De kan være røde, gule eller brune.';
const PUDS = 'Murstenene er dækket af puds og måske malet. Farven kan være hvad som helst.';

export const SPOR = {
  'taget/0/Københavnertag': { navn: 'Københavnertag', tekst: 'Skråt nederst mod gaden og næsten fladt øverst. Fra gaden kan man kun se den skrå del.', foto: 'ref_taget_0_3.webp' },
  'taget/1/Mansardtag': { navn: 'Mansardtag', tekst: 'Taget knækker: stejlt forneden, mindre stejlt foroven. Der er gerne vinduer i den stejle del.', foto: 'ref_taget_1_5.webp' },
  'taget/2/Valmtag': { navn: 'Valmtag', tekst: 'Taget skråner ned til alle sider, også ved bygningens ender, så der ikke er nogen gavl.', foto: 'ref_taget_2_5.webp' },
  'taget/3/Fladt tag': { navn: 'Fladt tag', tekst: 'Muren slutter i en lige kant, og fra gaden kan man ikke se noget tag.', foto: 'ref_taget_3_4.webp' },
  'taarn/0/Tårn & spir': { navn: 'Tårn eller spir', tekst: 'Et tårn, en kuppel eller et spir, der rager op over taget, tit på et hjørne. Det kan være lille.', foto: 'ref_taarn_0_1.webp' },
  'taarn/1/Frontspids': { navn: 'Frontspids', tekst: 'Et stykke af muren fortsætter op gennem tagkanten som en gavl.', foto: 'ref_taarn_1_1.webp' },
  'karnap': { navn: 'Karnap', tekst: KARNAP, foto: 'ref_karnap_1_4.webp' },
  'altan/jern': { navn: 'Jernaltan', tekst: 'Altan med et åbent værn af jern, som man kan se igennem.', foto: 'ref_altan_0_5.webp' },
  'altan/muret': { navn: 'Lukket altan', tekst: 'Altan med en tæt, glat forside, som en kasse uden på muren.', foto: 'ref_altan_1_1.webp' },
  'altan/indeliggende': { navn: 'Indeliggende altan', tekst: 'Altanen er trukket helt eller halvt ind i bygningen.', foto: 'ref_altan_2_5.webp' },
  'baand/0/Bånd & pynt': { navn: 'Bånd og pynt', tekst: 'Vandrette striber, rammer om vinduerne eller anden pynt på muren. Det kan være så lidt som en smal kant mellem to etager.', foto: 'ref_baand_0_1.webp' },
  'baand/1/Helt glat mur': { navn: 'Helt glat mur', tekst: 'Ingen striber, rammer eller anden pynt. Kun mur og vindueshuller.', foto: 'ref_baand_1_5.webp' },
  'murflade/puds': { navn: 'Pudset mur', tekst: PUDS, foto: 'ref_murflade_0_3.webp' },
  'murflade/blank': { navn: 'Blank mur', tekst: BLANK, foto: 'ref_murflade_1_3.webp' },
  'kvaderpuds/0/Kvaderpuds': { navn: 'Kvaderpuds', tekst: 'Pudsen nederst på bygningen er delt af dybe furer, så den ligner store stenblokke. Nogle gange er furerne kun vandrette.', foto: 'ref_kvaderpuds_0_2.webp' },
  'skala/0/3–4 etager': { navn: '3–4 etager', tekst: 'Tre eller fire etager, når kælder og tag ikke tælles med.', foto: 'ref_skala_0_4.webp' },
  'skala/1/5 etager': { navn: 'Fem etager', tekst: 'Fem etager, når kælder og tag ikke tælles med.', foto: 'ref_skala_1_1.webp' },
  'skala/2/Storkarré': { navn: 'Storkarré', tekst: 'Den samme bygning går hele vejen rundt om en gård. Fra gaden kan man kun se en del af den.', foto: 'ref_skala_2_2.webp' },
  'sokkel/0/Pudset sokkel': { navn: 'Pudset sokkel', tekst: 'Den nederste kant mod fortovet er pudset eller malet, tit i en anden farve end muren over.', foto: 'ref_sokkel_pudset.webp' },
  'sokkel/0/Granitsokkel': { navn: 'Granitsokkel', tekst: 'Den nederste kant mod fortovet er af tilhuggede sten med synlige fuger.', foto: 'ref_sokkel_0_4.webp' },
};

// The texts on the pages under Træk, in place of the ones in app/traits.js: plain words,
// short sentences, the same facts. `noter` has one line for each form, in the same order.
export const TRAEKTEKST = {
  taget: {
    om: 'Tagets form skifter med byggelovene og med, hvad man kunne bygge af.',
    pas: 'På en del ældre bygninger er taget hævet, eller der er bygget en etage på. Nogle gange kan man stadig se den oprindelige kant øverst på muren.',
    hvorfor: 'Efter loven fra 1856 måtte taget højst hælde 45 grader. Fra 1870–71 blev københavnertaget tilladt: en skrå side med kviste og en næsten flad top. Når man gjorde taget lavere, fik man lov til at bygge muren højere. Det kunne give en hel etage mere. Loven fra 1889 åbnede for mansardtage. Fra omkring 1915 fik de store karréer brede, rolige tegltage, og i 1930’erne gjorde jernbeton og tagpap det muligt at bygge helt flade tage.',
    noter: ['Skrå side af skifer med små kviste og en næsten flad top af tagpap eller zink.', 'Taget knækker i to hældninger, og den nederste er stejlest. Der er gerne vinduer i den.', 'Et stort, roligt tegltag, der skråner ned til alle sider.', 'Fladt eller næsten fladt tag. Muren slutter i en smal, lige kant.'],
  },
  taarn: {
    om: 'Et tårn på hjørnet eller en gavl, der fortsætter op gennem tagkanten.',
    pas: null,
    hvorfor: 'Loven fra 1856 satte faste grænser for højden, og der var ikke plads til spir og høje gavle. Efter loven fra 1889 kunne man få lov til at bygge tårne, kupler og spir ved brede gader, og det gjorde mange omkring år 1900. Efter omkring 1910 blev tagene roligere, og i 1920’erne var tårne sjældne.',
    noter: ['Et tårn med kuppel eller spir på et gadehjørne, tit beklædt med kobber.', 'En muret gavl over facaden, tit med svungne kanter.'],
  },
  skala: {
    om: 'Bygningerne vokser: først tre eller fire etager, så fem, og senere hele karréer og fritliggende blokke.',
    pas: null,
    hvorfor: 'Fra 1852 måtte man bygge frit på den anden side af Søerne, og brokvartererne begyndte med lave bygninger på smalle grunde. Fra omkring 1870 byggede man så højt, som loven tillod, og bygningerne fik fem etager og tætte baggårde. Efter bolignøden under 1. verdenskrig byggede man hele karréer omkring en grøn gård, tit med lån fra staten. Fra 1930’erne kom de fritliggende blokke, der vender efter solen.',
    noter: ['Lave etageejendomme fra brokvarterernes første tid.', 'Smalle bygninger med fem etager og én opgang, klemt inde mellem naboerne.', 'Én stor bygning i samme mursten hele vejen rundt om en fælles gård.', 'Fritliggende blokke med græs og træer imellem.'],
  },
  murflade: {
    om: 'Muren går fra puds til røde mursten. Senere kommer der også gule mursten og hvid puds.',
    pas: null,
    hvorfor: 'I 1850’erne var murstenene ofte ujævne og bløde. Derfor blev facaden pudset og malet, så den kunne holde til regnen. Puds var også på mode. Fra 1860’erne blev stenene bedre, og de røde mursten kunne stå frit mod gaden. De billigere gule sten blev tit brugt mod gården. Omkring 1930 ville man have rene flader uden pynt, enten i hvid puds eller i røde og gule mursten.',
    noter: ['Glat, pudset mur i én farve, ofte med enkle bånd.', 'Røde mursten med synlige fuger.', 'Lyse gule mursten eller helt glat, lys puds uden pynt.'],
  },
  baand: {
    om: 'Bånd mellem etagerne og rammer om vinduerne er almindelige fra 1850’erne til omkring 1915. Derefter bliver murene glattere, og i 1930’erne er mange helt uden pynt.',
    pas: 'På mange bygninger er pynten hugget af eller malet over. Så ser de yngre ud, end de er.',
    hvorfor: 'Fra 1870’erne kunne man bestille færdigstøbte dele til facaden fra et katalog. Derfor fik selv almindelige udlejningsejendomme rig pynt. Under 1. verdenskrig blev det dyrt at bygge, og mange arkitekter syntes, at påsat pynt var uærlig. Nu skulle muren og vinduerne klare sig selv.',
    noter: ['Bånd af puds eller gule sten mellem etagerne og rammer om vinduerne.', 'Ingen bånd og ingen rammer. Kun mur og vindueshuller.'],
  },
  vinduer: {
    om: 'Vinduerne går fra høje og smalle til brede og lave.',
    pas: 'Vinduerne er ofte skiftet ud, men hullet i muren har som regel stadig sin gamle form.',
    hvorfor: 'I 1800-tallet bar murstykkerne mellem vinduerne en stor del af bygningen. Derfor var vinduerne smalle, og de var høje for at give lys i stuerne. Omkring 1900 fik mange vinduer små ruder øverst. I 1920’erne blev de ens og tit delt i små ruder med sprosser. I 1930’erne kunne bjælker af jern og jernbeton bære muren over brede huller, og så kom de brede vinduer og hjørnevinduerne.',
    noter: ['Høje, smalle vinduer delt af et kors: to lave rammer øverst og to høje nederst.', 'Små ruder øverst og store ruder nederst.', 'Ens vinduer på række, delt i små, lige store ruder.', 'Brede vinduer i tre dele og vinduer, der går rundt om hjørnet.'],
  },
  karnap: {
    om: 'Et stykke af facaden, der stikker ud over fortovet fra 1. sal og op.',
    pas: null,
    hvorfor: 'Loven fra 1856 forbød karnapper ud over gaden. Loven fra 1889 tillod dem igen, og så kom der mange omkring år 1900. Efter 1915 blev de store karréer ofte flade igen, og der kom færre karnapper. I 1930’erne kom der flere igen, enkle og kantede, og nogle blev bygget sammen med en altan.',
    noter: ['Karnap over en stueetage med kvaderpuds, ofte med kobbertag og små ruder.', 'En enklere karnap af røde eller gule mursten.', 'En enkel, kantet karnap med brede vinduer over en glat sokkel.'],
  },
  altan: {
    om: 'Altanerne går fra små med jerngitter til lange rækker af lukkede kasser og senere altaner, der er trukket ind i bygningen.',
    pas: 'Nogle altaner er sat på mange år efter, at bygningen stod færdig. De kan have værn af stål eller glas.',
    hvorfor: 'Bygninger fra før 1890 har næsten aldrig altan. Omkring år 1900 fik flere bygninger små altaner med jerngitter, mest til pynt. I 1929 kom en ny brandregel: Man kunne nøjes med én sikker trappe, hvis hver lejlighed havde en altan, man kunne reddes fra. Derfor fik mange bygninger i 1930’erne altaner i lange rækker. Fra 1940’erne blev de tit trukket ind i bygningen.',
    noter: ['Åbent gitter af sort jern, tit med støtter under.', 'Lukkede kasser i lodrette rækker.', 'Altanen er trukket helt eller halvt ind i bygningen.'],
  },
  kvaderpuds: {
    om: 'Puds med dybe furer, så stueetagen ligner store stenblokke.',
    pas: 'Hvor der er butik, er kvaderpudsen ofte væk. Nogle gange kan man kun se den på resten af stueetagen og lige under 1. sal.',
    hvorfor: 'Kvaderpuds fik almindelige etageejendomme til at ligne et palæ af sandsten for langt færre penge. Furerne blev enten muret ind i væggen eller lavet i et tykt lag puds med stærk cement. Pudsen dækker som regel kælderen og stueetagen.',
    noter: [null],
  },
  sokkel: {
    om: 'Bygningens fod mod fortovet går fra granit eller puds til ét langt stykke støbt beton.',
    pas: null,
    hvorfor: 'I 1800-tallet skulle soklen holde til fugt, snavs og stød. Den var som regel pudset og nogle gange af hugget granit. Omkring 1900 blev beton almindelig i fundamenterne under jorden, og i de næste årtier blev flere og flere sokler støbt i ét glat stykke.',
    noter: ['Store stenblokke med synlige fuger eller en tyk, pudset fod.', 'Ét glat, gråt bånd uden fuger.'],
  },
};
