/** The parts of Deno that the functions use. Its own types would clash with those of the browser and Node. */
declare namespace Deno {
  interface Conn {
    readonly readable: ReadableStream<Uint8Array>;
    readonly writable: WritableStream<Uint8Array>;
    close(): void;
  }
  const env: { get(name: string): string | undefined };
  function serve(handler: (request: Request) => Response | Promise<Response>): void;
  function resolveDns(name: string, type: "A"): Promise<string[]>;
  function connect(to: { hostname: string; port: number }): Promise<Conn>;
  function startTls(connection: Conn, options: { hostname: string; alpnProtocols: string[] }): Promise<Conn>;
}
