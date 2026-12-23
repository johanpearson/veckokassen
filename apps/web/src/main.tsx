import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import "./design/app.css";
import { PlatesScreen } from "./plates/PlatesScreen";

const root = document.getElementById("root");
if (!root) throw new Error("index.html has no #root");
// shortcut: one test page needs no router, add one with the second real screen.
const isPlates = location.pathname === `${import.meta.env.BASE_URL}tallrikar`;
createRoot(root).render(
  <StrictMode>
    {isPlates ? <PlatesScreen /> : <App />}
  </StrictMode>,
);
if (import.meta.env.PROD) void navigator.serviceWorker?.register(`${import.meta.env.BASE_URL}sw.js`);
