import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { Toaster } from "sonner";
import App from "./App";
import { ThemeProvider } from "@/hooks/use-theme";
import "./styles.css";

createRoot(document.getElementById("root")!).render(<StrictMode><ThemeProvider><BrowserRouter><App /></BrowserRouter><Toaster richColors position="bottom-right" closeButton /></ThemeProvider></StrictMode>);
