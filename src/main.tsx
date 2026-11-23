import { createRoot } from "react-dom/client";
import App from "./App";
import "./styles.css";
import "./roadtrip.css";
import "./hud.css";
import "./character.css";
import "./location.css";
import { ErrorBoundary } from "./ui/ErrorBoundary";
createRoot(document.getElementById("root")!).render(<ErrorBoundary><App /></ErrorBoundary>);
