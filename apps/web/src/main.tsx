import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { HomeScreen } from "./home/HomeScreen";

const root = document.getElementById("root");
if (!root) throw new Error("index.html saknar #root");
createRoot(root).render(
  <StrictMode>
    <HomeScreen />
  </StrictMode>,
);
