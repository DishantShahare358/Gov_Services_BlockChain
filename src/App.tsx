import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import Index from "./pages/Index";
import Services from "./pages/Services";
import Dashboard from "./pages/Dashboard";
import OfficerDashboard from "./pages/OfficerDashboard";
import OfficerApplicationDetails from "./pages/OfficerApplicationDetails";
import Profile from "./pages/Profile";
import TrackApplication from "./pages/TrackApplication";
import ApplicationForm from "./pages/ApplicationForm";
import Login from "./pages/Login";
import Register from "./pages/Register";
import NotFound from "./pages/NotFound";
import OfficerRegister from "./pages/OfficerRegister";
import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminOfficers from "./pages/admin/AdminOfficers";
import AdminDepartments from "./pages/admin/AdminDepartments";
import AdminAnalytics from "./pages/admin/AdminAnalytics";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/officer-register" element={<OfficerRegister />} />
            <Route path="/services" element={<Services />} />
            <Route path="/services/:serviceId" element={<Services />} />
            <Route path="/apply/:serviceId" element={<ApplicationForm />} />
            <Route path="/applications" element={<Dashboard />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/officer-dashboard" element={<OfficerDashboard />} />
            <Route path="/officer/application/:applicationId" element={<OfficerApplicationDetails />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/track" element={<TrackApplication />} />
            <Route path="/admin" element={<AdminDashboard />} />
            <Route path="/admin/officers" element={<AdminOfficers />} />
            <Route path="/admin/departments" element={<AdminDepartments />} />
            <Route path="/admin/analytics" element={<AdminAnalytics />} />
            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;
