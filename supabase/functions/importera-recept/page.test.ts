import { expect, test } from "vitest";
import { type Connection, fetchPage, type Network } from "./page.ts";

const html = "<h1>Påhittad sida</h1>";
const ok = (body = html, headers = "") => `HTTP/1.1 200 OK\r\nContent-Type: text/html\r\n${headers}\r\n${body}`;
const redirect = (to: string) => `HTTP/1.1 302 Found\r\nLocation: ${to}\r\n\r\n`;

interface Internet {
  readonly names?: Record<string, readonly string[]>;
  /** The answers in order, whatever is asked for. */
  readonly answers: readonly (string | Uint8Array)[];
}

/** A network where every name is public unless something else is said, and which writes down what it was asked. */
function internet({ names = {}, answers }: Internet) {
  const connected: { address: string; hostname: string; request: string }[] = [];
  const network: Network = {
    addressesOf: async (hostname) => names[hostname] ?? ["93.184.216.34"],
    connect: async ({ address, hostname }): Promise<Connection> => {
      const answer = answers[connected.length] ?? "";
      const seen = { address, hostname, request: "" };
      connected.push(seen);
      return {
        send: async (bytes) => void (seen.request = new TextDecoder().decode(bytes)),
        async *received() {
          const bytes = typeof answer === "string" ? new TextEncoder().encode(answer) : answer;
          // In small parts, because that is how a network delivers them.
          for (let at = 0; at < bytes.length; at += 1000) yield bytes.slice(at, at + 1000);
        },
        close: () => {},
      };
    },
  };
  return { network, connected };
}

const link = "https://recept.example/gryta?id=1#kommentarer";

test("BR-11-B hämtar sidan från adressen som kontrollerades, med certifikat för sajtens namn", async () => {
  const { network, connected } = internet({ answers: [ok()] });
  expect(await fetchPage(link, network)).toEqual({ kind: "page", html, url: "https://recept.example/gryta?id=1" });
  expect(connected).toMatchObject([{ address: "93.184.216.34", hostname: "recept.example" }]);
  expect(connected[0]?.request).toMatch(/^GET \/gryta\?id=1 HTTP\/1\.1\r\nHost: recept\.example\r\n/);
});

test("BR-11-B säger vem som hämtar, utan personuppgifter", async () => {
  const { network, connected } = internet({ answers: [ok()] });
  await fetchPage(link, network);
  expect(connected[0]?.request).toContain("\r\nUser-Agent: Veckokassen/1.0 (one recipe, asked for by a person)\r\n");
});

test("BR-11-B nekar en orimligt lång länk", async () => {
  expect(await fetchPage(`https://recept.example/${"a".repeat(2000)}`, internet({ answers: [ok()] }).network)).toEqual({ kind: "invalid-link" });
});

test("BR-11-B godtar en länk som slutar med frågetecken", async () => {
  expect(await fetchPage("https://recept.example/gryta?", internet({ answers: [ok()] }).network)).toMatchObject({ kind: "page" });
});

test("BR-11-B följer en omdirigering med å, ä och ö och bryr sig inte om resten av svaret", async () => {
  const { network, connected } = internet({ answers: ["HTTP/1.1 301 Moved\r\nLocation: /köttbullar–sås\r\nContent-Length: 99\r\n\r\nhal", ok()] });
  expect(await fetchPage(link, network)).toMatchObject({ kind: "page" });
  expect(connected[1]?.request).toContain("GET /k%C3%B6ttbullar%E2%80%93s%C3%A5s HTTP/1.1");
});

test.each([
  "inte en länk",
  "",
  "http://recept.example/",
  "ftp://recept.example/",
  "file:///etc/passwd",
  "https://anna:hemligt@recept.example/",
  "https://recept.example:8443/",
  "https://localhost/",
  "https://kong/",
  "https://127.0.0.1/",
  "https://0x7f.1/",
  "https://2130706433/",
  "https://93.184.216.34/",
  "https://[::1]/",
  "https://[::ffff:10.0.0.1]/",
  "https://[2606:2800:220:1::1]/",
])("BR-11-B nekar länken %s utan att ansluta", async (unsafe) => {
  const { network, connected } = internet({ answers: [ok()] });
  expect(await fetchPage(unsafe, network)).toEqual({ kind: "invalid-link" });
  expect(connected).toEqual([]);
});

const internal = [
  "0.0.0.0", "10.1.2.3", "100.64.0.1", "127.0.0.1", "169.254.169.254", "172.16.0.1", "172.31.255.255", "192.0.0.1", "192.0.2.1", "192.88.99.1",
  "192.168.1.1", "198.18.0.1", "198.19.255.255", "198.51.100.1", "203.0.113.1", "224.0.0.1", "240.0.0.1", "255.255.255.255", "::1", "fd00::1", "", "10.1",
];

test.each(internal)("BR-11-B ansluter aldrig till ett namn som pekar på %s", async (address) => {
  const { network, connected } = internet({ names: { "recept.example": [address] }, answers: [ok()] });
  expect(await fetchPage(link, network)).toEqual({ kind: "unreachable" });
  expect(connected).toEqual([]);
});

test.each(["1.1.1.1", "100.63.0.1", "100.128.0.1", "172.15.0.1", "172.32.0.1", "192.0.1.1", "192.167.0.1", "198.17.0.1", "198.20.0.1", "223.255.255.255"])(
  "BR-11-B når den publika adressen %s",
  async (address) => {
    const { network } = internet({ names: { "recept.example": [address] }, answers: [ok()] });
    expect(await fetchPage(link, network)).toMatchObject({ kind: "page" });
  },
);

test("BR-11-B nekar ett namn där en av adresserna är intern", async () => {
  const { network, connected } = internet({ names: { "recept.example": ["93.184.216.34", "10.0.0.1"] }, answers: [ok()] });
  expect(await fetchPage(link, network)).toEqual({ kind: "unreachable" });
  expect(connected).toEqual([]);
});

test("BR-11-B ett namn som byter adress mellan kontroll och anslutning kommer inte förbi", async () => {
  const { network, connected } = internet({ answers: [ok()] });
  const lookups = [["93.184.216.34"], ["127.0.0.1"]];
  expect(await fetchPage(link, { ...network, addressesOf: async () => lookups.shift() ?? [] })).toMatchObject({ kind: "page" });
  expect(connected).toMatchObject([{ address: "93.184.216.34" }]);
});

test("BR-11-B följer en omdirigering och ger sidans riktiga adress", async () => {
  const { network, connected } = internet({ answers: [redirect("/ny"), redirect("https://www.recept.example/ny"), ok()] });
  expect(await fetchPage(link, network)).toMatchObject({ kind: "page", url: "https://www.recept.example/ny" });
  expect(connected.map(({ hostname }) => hostname)).toEqual(["recept.example", "recept.example", "www.recept.example"]);
});

test.each(["http://recept.example/", "https://127.0.0.1/", "https://intern.example/", "https://[::1]/", "https://recept.example:22/", "file:///etc/passwd"])(
  "BR-11-B följer inte en omdirigering till %s",
  async (to) => {
    const { network, connected } = internet({ names: { "intern.example": ["192.168.0.1"] }, answers: [redirect(to), ok()] });
    expect(await fetchPage(link, network)).toEqual({ kind: "unreachable" });
    expect(connected).toHaveLength(1);
  },
);

test("BR-11-B ger upp efter fem omdirigeringar", async () => {
  const { network, connected } = internet({ answers: Array.from({ length: 9 }, () => redirect("/igen")) });
  expect(await fetchPage(link, network)).toEqual({ kind: "unreachable" });
  expect(connected).toHaveLength(6);
});

const latin1 = (text: string) => Uint8Array.from(text, (character) => character.charCodeAt(0));

test.each<[string, string | Uint8Array, string]>([
  ["i delar", ok("4\r\n<h1>\r\nA;x=y\r\nPåhittad \r\n9\r\nsida</h1>\r\n0\r\n\r\n", "Transfer-Encoding: chunked\r\n"), html],
  ["med angiven längd", ok(`${html}skräp`, `content-length: ${new TextEncoder().encode(html).length}\r\n`), html],
  ["med gammal teckenkodning", latin1(`HTTP/1.1 200 OK\r\nContent-Type: text/html; charset="ISO-8859-1"\r\n\r\n${html}`), html],
  ["med nollor och mellanslag i en dels storlek", ok(`00000017  \r\n${html}\r\n0\r\n\r\n`, "Transfer-Encoding: chunked\r\n"), html],
  ["med längden angiven två gånger", ok("hej", "Content-Length: 3\r\nContent-Length: 3\r\n"), "hej"],
  ["som säger att det är okomprimerat", ok(html, "Content-Encoding: Identity\r\n"), html],
  ["med teckenkodningen i sidan", latin1(`HTTP/1.1 200 OK\r\nContent-Type: text/html\r\n\r\n<meta charset="iso-8859-1">å`), '<meta charset="iso-8859-1">å'],
  ["med okänd teckenkodning", ok().replace("text/html", "text/html; charset=påhittad"), html],
])("BR-11-B läser ett svar %s", async (_, answer, expected) => {
  expect(await fetchPage(link, internet({ answers: [answer] }).network)).toMatchObject({ kind: "page", html: expected });
});

test.each<[string, string]>([
  ["säger att sidan saknas", "HTTP/1.1 404 Not Found\r\n\r\nSaknas"],
  ["säger nej", "HTTP/1.1 403 Forbidden\r\n\r\n"],
  ["är tomt", ""],
  ["inte är HTTP", "SSH-2.0-OpenSSH\r\n\r\n"],
  ["är avbrutet", ok("hal", "Content-Length: 100\r\n")],
  ["är avbrutet mitt i en del", ok("FF\r\n<h1>", "Transfer-Encoding: chunked\r\n")],
  ["har trasiga delar", ok("zz\r\n<h1>\r\n0\r\n\r\n", "Transfer-Encoding: chunked\r\n")],
  ["är komprimerat fast vi inte bad om det", ok(html, "Content-Encoding: gzip\r\n")],
  ["omdirigerar till ingenstans", "HTTP/1.1 302 Found\r\n\r\n"],
  ["är för stort", ok("x".repeat(3_000_001))],
])("BR-11-B når inte sidan när svaret %s", async (_, answer) => {
  expect(await fetchPage(link, internet({ answers: [answer] }).network)).toEqual({ kind: "unreachable" });
});

test("BR-11-B slutar läsa ett svar som aldrig tar slut", async () => {
  let sent = 0;
  let closed = false;
  const { network } = internet({ answers: [] });
  const endless: Connection = {
    send: async () => {},
    async *received() {
      while (true) yield new Uint8Array((sent += 100_000) && 100_000);
    },
    close: () => void (closed = true),
  };
  expect(await fetchPage(link, { ...network, connect: async () => endless })).toEqual({ kind: "unreachable" });
  expect(sent).toBeLessThan(3_200_000);
  expect(closed).toBe(true);
});

test("BR-11-B når inte sidan när namnet inte finns eller anslutningen nekas", async () => {
  const { network } = internet({ answers: [] });
  const fail = () => Promise.reject(new Error("nej"));
  expect(await fetchPage(link, { ...network, addressesOf: fail })).toEqual({ kind: "unreachable" });
  expect(await fetchPage(link, { ...network, addressesOf: async () => [] })).toEqual({ kind: "unreachable" });
  expect(await fetchPage(link, { ...network, connect: fail })).toEqual({ kind: "unreachable" });
});
