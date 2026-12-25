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
    aioli, ajvar, ananas, apelsin, apelsiner, apelsinjuice, banan, bananer, basilikablad, bladselleri, brie, bröd, buljong på grönsaker, bönor, bönpasta,
    cayennepeppar, cheddar, chili, chiliflingor, chilipulver, chilisås, choklad, chutney, citronjuice, citronklyftor, citronsaft, coleslaw, cornflakes,
    crème fraîche, curryblad, delikatesspotatis, dragon, edamamebönor, enbär, filodeg, fläderblomssaft, formbröd, frukt, frön,
    färskost, getost, glasnudlar, gnocchi, gochujang, granatäpple, gruyère, grönkål, grönsaker, grönsaksbuljong,
    grönsaksbuljongtärning, grönsaksbuljongtärningar, grönsallad, hallon, haloumi, hasselnötter, havregryn, havregrädde, hoisinsås, hummus, hönsägg,
    ingefära, jalapeño, jordgubbar, jordnötter, jäst, kajennpeppar, kapris, kardemumma, keso, kikärtsmjöl, kikärtsspad, kokosflingor, koriander,
    korianderfrön, kronärtskocka, kronärtskockor, krutonger, kvarg, kål, limejuice, limeklyftor, limesaft, lingon, lingonsylt, linser, lök, lökpulver,
    maizena, mandel, mango, mango chutney, margarin, mascarpone, matolja, mejram, miso, misopasta, mjöl, muskot, muskotnöt, mynta, müsli, naanbröd,
    nejlika, nudlar, nötter, oregano, pajdeg, paneer, panko, pastavatten, pecorino, pepparrot, pesto, philadelphiaost, pinjenötter, pizzadeg,
    polenta, portabellosvampar, prästost, pumpa, pumpafrön, purjo, päron, ramennudlar, ricotta, risnudlar, rosmarin, rostad lök, rucola,
    russin, rädisor, rättika, rödvin, rött vin, salladshuvud, salladsmix, saltgurka, salvia, sambal oelek, senap, sesam, sharonfrukt, sirap, smetana,
    småpotatis, smördeg, soja, solrosfrön, soltorkade tomater, squash, sriracha, stjärnanis, surdegsbröd, surkål, svamp, sweet chilisås, sylt, syltlök,
    tabasco, taco kryddmix, tacokrydda, tacokryddmix, tacoskal, tacosås, tahini, tempeh, teriyakisås, timjan, tomatketchup, tomatpassata, tomatsås,
    tortilla, tortillachips, tranbär, turkisk yoghurt, tzatziki, valnötter, vaniljsocker, vin, vinbärsgelé, vinäger, vit sparris, vitkålshuvud,
    vitlökspulver, vitt vin, västerbottenost, västerbottensost, yoghurt, ädelost, ättika, ättiksgurka, öl, ört de provence, örter, örtsalt`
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
