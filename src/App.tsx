import { Route, Routes } from "react-router-dom";
import { AppShell } from "@/components/layout/app-shell";
import { DashboardPage } from "@/pages/dashboard-page";
import { HistoryPage } from "@/pages/history-page";
import { PostgresPage } from "@/pages/postgres-page";
import { ProviderPage } from "@/pages/provider-page";
import { SettingsPage } from "@/pages/settings-page";

export default function App() {
  return <AppShell><Routes><Route path="/" element={<DashboardPage />} /><Route path="/postgres" element={<PostgresPage />} /><Route path="/firebird" element={<ProviderPage provider="Firebird" description="Restauração isolada de arquivos FBK para FDB com detecção do gbak." ready />} /><Route path="/nasajon" element={<ProviderPage provider="Nasajon" description="Provider preparado para receber o processo oficial de restauração Nasajon." />} /><Route path="/history" element={<HistoryPage />} /><Route path="/settings" element={<SettingsPage />} /></Routes></AppShell>;
}
