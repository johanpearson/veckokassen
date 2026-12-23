import { execSync } from "node:child_process";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

process.env.VITE_COMMIT = execSync("git rev-parse --short=7 HEAD", { encoding: "utf8" }).trim();

export default defineConfig({
  base: "/veckokassen/",
  plugins: [react()],
});
