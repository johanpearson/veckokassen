const recipes = {
  title: "Recepten",
  texts: ["Förslagen kommer från ReceptAPI, från appens egna grundrecept och från recept som ni själva lägger till.", "Näringsvärdena räknar vi ut från ingredienserna, med värden från Livsmedelsverket."],
};
const estimated = "En vara på listan som är märkt med ca har vårt uppskattade pris. Rättar ni det använder vi ert nästa gång.";
const allergies = { title: "Allergier", texts: ["När ni väljer rätter till veckan döljer vi recept med det ni är allergiska mot, och recept där vi inte vet säkert. Vi kan ändå ha tolkat en ingrediens fel.", "Läs alltid originalreceptet och förpackningen när någon är allergisk."] };
const shared = { title: "Det ni delar", texts: ["Alla i hushållet ser och kan ändra samma veckor, recept, inköpslistor och allergier. De ser också ditt namn, men inte din e-postadress.", "Andra hushåll ser inget av det."] };

export const howItWorksTexts = {
  title: "Så funkar appen",
  /** A household without prices from stores has only estimated ones. */
  parts: (hasStorePrices: boolean) => [
    recipes,
    {
      title: "Priserna",
      texts: hasStorePrices ? ["Butikernas priser kommer från Primat. Vi hämtar dem för de butiker ni har valt, men alla varor finns inte där.", estimated] : ["Ni har uppskattade priser. Den som driver appen kan slå på priser från era egna butiker.", estimated],
    },
    allergies,
    shared,
  ],
};
