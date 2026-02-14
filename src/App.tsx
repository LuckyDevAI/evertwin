import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Index from "./pages/Index";
import Home from "./pages/Home";
import HeirViewer from "./pages/HeirViewer";
import ResetPassword from "./pages/ResetPassword";
import AdminDashboard from "./pages/AdminDashboard";
import ManagerDashboard from "./pages/ManagerDashboard";
import SubscriptionsDashboard from "./pages/SubscriptionsDashboard";
import RoleGuard from "./components/RoleGuard";
import NotFound from "./pages/NotFound";
import Install from "./pages/Install";
import Store from "./pages/Store";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Index />} />
          <Route path="/home" element={<Home />} />
          <Route path="/viewer" element={<HeirViewer />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/admin" element={<RoleGuard requiredRole="admin"><AdminDashboard /></RoleGuard>} />
          <Route path="/manager" element={<RoleGuard requiredRole="manager"><ManagerDashboard /></RoleGuard>} />
          <Route path="/abbonamenti" element={<RoleGuard requiredRole="admin"><SubscriptionsDashboard /></RoleGuard>} />
          <Route path="/install" element={<Install />} />
          <Route path="/store" element={<Store />} />
          {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
