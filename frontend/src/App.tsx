import { BrowserRouter, Route, Routes } from "react-router";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { NotFoundPage } from "@/pages/NotFoundPage";
import { OverviewPage } from "@/pages/OverviewPage";
import { ServerDetailPage } from "@/pages/ServerDetailPage";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<DashboardLayout />}>
          <Route index element={<OverviewPage />} />
          <Route path="servers/:id" element={<ServerDetailPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
