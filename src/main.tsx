import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/geist";
import "@fontsource/geist-mono/400.css";
import "./controls.css";
import "./base.css";
import { People } from "./People";
import { migrateStoredSettings } from "./studio/hooks";

migrateStoredSettings();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <div className="avatar-studio">
      <header className="brand"><img src={`${import.meta.env.BASE_URL}amsal.png`} alt="" />Amsal</header>
      <People />
    </div>
  </StrictMode>
);
