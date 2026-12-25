import { foodFor, type PlateForm, type PlateIngredient } from "./plate-foods.ts";
import { productFor } from "./products.ts";

export type Ware = Pick<PlateIngredient, "name">;

/** Drawn as the main thing on the plate, and still vegetarian. */
const vegetarianForms = new Set<PlateForm>(["halloumi", "lentils", "egg", "tofu", "burger"]);
/** Ravioli is often filled with meat. */
const tellsNothing = new Set<PlateForm>(["unknown", "tortellini"]);

// shortcut: only the wares we have met, add more when a recipe asks about one that is plain. A missing one costs the person a press, a wrong one gives wrong food.
const plainNames = new Set(
  `
    agavesirap, aioli, ajvar, ajvar relish, ananas, apelsin, apelsiner, apelsinjuice, aprikoser, babyplommontomater, bambuskott, banan, bananer,
    bananschalottenlök, bananschalottenlökar, basilikablad, bladselleri, blåbär, bockhornsklöver, brie, brysselkål, bröd, buljong på grönsaker,
    burrata, butternutpumpa, butternutsquash, böngroddar, bönor, bönpasta, calvados, cayennepeppar, cheddar, chiafrön, chili, chiliflingor,
    chilifrukt, chilifrukter, chilipulver, chilisås, chipotle, chipotlepasta, choklad, chutney, citrongräs, citronjuice, citronklyftor, citronsaft,
    cognac, coleslaw, cornflakes, cottage cheese, crème fraîche, curryblad, dadlar, delikatesspotatis, dillkronor, dillkvistar, dinkelmjöl, dragon,
    durumvete, edamamebönor, enbär, endive, fikon, filodeg, fint salt, fläderblomssaft, formbröd, frukt, frön, fänkålsfrön, färskost, getost,
    glasnudlar, gnocchi, gochujang, gorgonzola, grahamsmjöl, granatäpple, grillkrydda, grillost, groddar, grovt salt, gruyère, grönkål, grönsaker,
    grönsaksbuljong, grönsaksbuljongtärning, grönsaksbuljongtärningar, grönsallad, hallon, haloumi, harissa, hasselnötter, havredryck, havregryn,
    havregrädde, havremjöl, herbes de provence, hoisinsås, hummus, hönsägg, ingefära, italiensk kryddmix, jalapeño, jordgubbar, jordnötssmör,
    jordnötter, jordärtskocka, jordärtskockor, jäst, kajennpeppar, kanelstång, kanelstänger, kapris, kardemumma, karljohansvamp, katrinplommon, keso,
    kikärtsmjöl, kikärtsspad, kokosflingor, kokosgrädde, kombu, konjak, koriander, korianderfrön, kronärtskocka, kronärtskockor, kruksallad,
    krutonger, kryddmix, kryddpeppar, kvarg, kål, kålrot, kålrötter, körvel, libbsticka, limeblad, limejuice, limeklyftor, limesaft, linfrön, lingon,
    lingonsylt, linser, lök, lökpulver, lönnsirap, madeira, maizena, majsmjöl, manchego, mandel, mandelmjöl, mango, mango chutney, mangold,
    mannagryn, margarin, mascarpone, matolja, mejram, melon, minutspenat, mirin, miso, misopasta, mixsallad, mjöl, muscovadosocker, muskot,
    muskotnöt, mynta, müsli, naanbröd, nachochips, nachos, nejlika, nektariner, nori, nudlar, nötter, okra, oregano, ostronskivling, pajdeg, paneer,
    panko, pastavatten, pecorino, pekannötter, pepparrot, pepparrotsvisp, persikor, pesto, philadelphiaost, pinjenötter, piri piri, pistagenötter,
    pizzadeg, plommon, polenta, portabellosvampar, portvin, potatismjöl, prästost, pumpa, pumpafrön, purjo, pärllök, pärllökar, päron, ramennudlar,
    ras el hanout, ricotta, risnudlar, roquefort, rosmarin, rostad lök, rosépeppar, rucola, russin, rågmjöl, råsocker, rädisor, rättika, röda vinbär,
    rödvin, rönnbärsgelé, rött vin, saffran, sake, salladshuvud, salladsmix, saltgurka, salvia, sambal oelek, savojkål, senap, senapsfrön, sesam,
    sesamfrön, sharonfrukt, sherry, shiitake, sirap, smetana, småpotatis, smördeg, soja, sojagrädde, solrosfrön, soltorkade tomater, squash,
    sriracha, steklök, steklökar, stjärnanis, sumak, surdegsbaguette, surdegsbröd, surkål, svamp, svartkål, svartvinbärsgelé,
    sweet chilisås, sylt, syltlök, tabasco, taco kryddmix, tacokrydda, tacokryddmix, tacoskal, tacosås, tahini, tempeh, teriyakisås, timjan,
    tomatketchup, tomatpassata, tomatsås, tortilla, tortillachips, tranbär, trattkantareller, turkisk yoghurt, tzatziki, vallmofrön, valnötskärnor,
    valnötter, vaniljsocker, vattenkastanjer, vattenmelon, vetemjöl special, vin, vinbär, vinbärsgelé, vinäger, vit sparris, vitkålshuvud,
    vitlökspulver, vitlökssalt, vitt bröd, vitt vin, västerbottenost, västerbottensost, wokgrönsaker, yoghurt, zaatar, ädelost, äppelcider,
    äppeljuice, äppelmos, ättika, ättiksgurka, öl, ört de provence, örter, örtkryddor, örtsalt`
    .trim()
    .split(/,\s+/u),
);

/** Certain to be vegetarian. */
export function isPlain({ name }: Ware): boolean {
  if (plainNames.has(name)) return true;
  const product = productFor(name);
  if (product) return product.group !== "meat";
  const food = foodFor({ name, grams: 0 });
  // No food means that it is cooked into the dish, like butter.
  return !food || vegetarianForms.has(food.form) || (food.role !== "protein" && !tellsNothing.has(food.form));
}
