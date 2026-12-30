import Admin from "../pages/Admin";
import React from "react";
import { createRoot } from "react-dom/client";
import Home from "../pages/_index";
import "../base.css";

if (location.pathname === "/orxan") {
  document.title = "Qurdum.az";
  let robots = document.querySelector('meta[name="robots"]');
  if (!robots) {
    robots = document.createElement("meta");
    robots.setAttribute("name", "robots");
    document.head.appendChild(robots);
  }
  robots.setAttribute("content", "noindex,nofollow,noarchive,nosnippet");
}

createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    {location.pathname === "/orxan" ? <Admin /> : <Home />}
  </React.StrictMode>
);

window.addEventListener("popstate", () => location.reload());
