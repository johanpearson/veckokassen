import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./design/app.css";
import { HomeScreen } from "./home/HomeScreen";

const root = document.getElementById("root");
if (!root) throw new Error("index.html has no #root");
createRoot(root).render(
  <StrictMode>
    <HomeScreen />
  </StrictMode>,
);
