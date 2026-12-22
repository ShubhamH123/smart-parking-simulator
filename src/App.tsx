import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { Toaster } from "@/components/ui/sonner";
import AppLayout from "@/layouts/AppLayout";
import AdminPage from "@/pages/AdminPage";
import AnalyticsPage from "@/pages/AnalyticsPage";
import BookSlotPage from "@/pages/BookSlotPage";
import BookingsPage from "@/pages/BookingsPage";
import DashboardPage from "@/pages/DashboardPage";
import EnergyPage from "@/pages/EnergyPage";
import InterdisciplinaryPage from "@/pages/InterdisciplinaryPage";
import IoTPage from "@/pages/IoTPage";
import LandingPage from "@/pages/LandingPage";
import LiveStatusPage from "@/pages/LiveStatusPage";
import LoginPage from "@/pages/LoginPage";
import NotFoundPage from "@/pages/NotFoundPage";
import ParkingMapPage from "@/pages/ParkingMapPage";
import ProfilePage from "@/pages/ProfilePage";
import SignupPage from "@/pages/SignupPage";

const queryClient = new QueryClient();

export default function App() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <Routes>
            {/* Public routes */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/signup" element={<SignupPage />} />

            {/* Authenticated app shell */}
            <Route element={<AppLayout />}>
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/live" element={<LiveStatusPage />} />
              <Route path="/map" element={<ParkingMapPage />} />
              <Route path="/book" element={<BookSlotPage />} />
              <Route path="/bookings" element={<BookingsPage />} />
              <Route path="/analytics" element={<AnalyticsPage />} />
              <Route path="/iot" element={<IoTPage />} />
              <Route path="/eee" element={<EnergyPage />} />
              <Route path="/interdisciplinary" element={<InterdisciplinaryPage />} />
              <Route path="/admin" element={<AdminPage />} />
              <Route path="/profile" element={<ProfilePage />} />
            </Route>

            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </BrowserRouter>
        <Toaster position="top-right" richColors />
      </QueryClientProvider>
    </ErrorBoundary>
  );
}
