/** Entry point for the single-file preview (npm run preview). */
import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import BookPage from "@/app/book/page";
import LoginPage from "@/app/login/page";
import HomePage from "@/app/page";
import TrackPage from "@/app/track/page";

const PAGES: Record<string, () => React.ReactNode> = {
  "#/book": BookPage,
  "#/track": TrackPage,
  "#/login": LoginPage,
};

function App() {
  const [hash, setHash] = useState(window.location.hash);

  useEffect(() => {
    const update = () => setHash(window.location.hash);
    window.addEventListener("hashchange", update);
    return () => window.removeEventListener("hashchange", update);
  }, []);

  useEffect(() => {
    if (!hash || hash.startsWith("#/")) window.scrollTo({ top: 0, behavior: "instant" });
    else document.getElementById(hash.slice(1))?.scrollIntoView();
  }, [hash]);

  const Page = PAGES[hash] ?? HomePage;
  return <Page key={PAGES[hash] ? hash : "home"} />;
}

createRoot(document.getElementById("root")!).render(<App />);
