/** Ranges that are not on the public internet: https://www.iana.org/assignments/iana-ipv4-special-registry */
const internal = [
  "0.0.0.0/8", "10.0.0.0/8", "100.64.0.0/10", "127.0.0.0/8", "169.254.0.0/16", "172.16.0.0/12", "192.0.0.0/24", "192.0.2.0/24", "192.88.99.0/24",
  "192.168.0.0/16", "198.18.0.0/15", "198.51.100.0/24", "203.0.113.0/24", "224.0.0.0/3",
].map((range) => {
  const [start = "", bits] = range.split("/");
  const size = 2 ** (32 - Number(bits));
  return { start: toNumber(start), end: toNumber(start) + size };
});

export function isPublicAddress(address: string): boolean {
  if (!/^\d{1,3}(?:\.\d{1,3}){3}$/.test(address)) return false;
  const number = toNumber(address);
  return internal.every(({ start, end }) => number < start || number >= end);
}

function toNumber(address: string): number {
  return address.split(".").reduce((sum, part) => sum * 256 + Number(part), 0);
}
