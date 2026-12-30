import type { ApiUsage } from "./api-usage";

const number = new Intl.NumberFormat("sv-SE");
const day = new Intl.DateTimeFormat("sv-SE", { day: "numeric", month: "short" });

// The limits are in claim_primat_prices and claim_receptapi.
const maxRows = 1900;
const maxCalls = 90;

const withRefusal = (text: string, { refusedStatus }: Pick<ApiUsage["primat"], "refusedStatus">) =>
  refusedStatus === null ? text : `${text}. Har sagt nej med svarskoden ${refusedStatus}, så vi frågar inte mer. Se docs/SETUP.md.`;

function pricesText({ pricesAt, priceRows }: ApiUsage["primat"]): string {
  if (!pricesAt) return "Visas efter nästa hämtning";
  // The month can end with a period of its own.
  return `${day.format(new Date(pricesAt)).replace(/\.$/, "")}. ${number.format(priceRows)} av ${number.format(maxRows)} rader`;
}

export const apiUsageTexts = {
  title: "Räcker dagens hämtningar?",
  unreachable: "Vi når inte siffrorna just nu.",
  rows: ({ primat, receptApi, storesWaiting, searchesLeft }: ApiUsage) => [
    { title: "Butikernas priser", text: withRefusal(pricesText(primat), primat) },
    { title: "Butiker som väntar på kampanjer", text: `${storesWaiting} ${storesWaiting === 1 ? "butik" : "butiker"}` },
    { title: "Varor kvar att söka", text: `${number.format(searchesLeft)} ${searchesLeft === 1 ? "sökning" : "sökningar"}, utöver receptens egna varor` },
    { title: "Recept från ReceptAPI", text: withRefusal(`${Math.min(receptApi.calls, maxCalls)} av ${maxCalls} anrop i dag`, receptApi) },
  ],
};
