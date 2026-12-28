import { type ReactNode, StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import "./design/app.css";
import "./navigation/close-keyboard";
import { PlatesScreen } from "./plates/PlatesScreen";
import { missingTexts } from "./styleguide/missing.texts";

const root = document.getElementById("root");
if (!root) throw new Error("index.html has no #root");
const show = (screen: ReactNode) => createRoot(root).render(<StrictMode>{screen}</StrictMode>);
// The test pages work without an account, the other addresses are in SignedIn.
const path = location.pathname.slice(import.meta.env.BASE_URL.length);
if (path === "styleguide") {
  import("./styleguide/StyleguideScreen").then(
    ({ StyleguideScreen }) => show(<StyleguideScreen />),
    () => show(<main className="content">{missingTexts.styleguide}</main>),
  );
} else show(path === "tallrikar" ? <PlatesScreen /> : <App />);
if (import.meta.env.PROD) void navigator.serviceWorker?.register(`${import.meta.env.BASE_URL}sw.js`);
