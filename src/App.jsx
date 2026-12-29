import { lazy, Suspense, useEffect, useRef } from "react";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { GlobalLoaderProvider, useGlobalLoader } from "./hooks/useGlobalLoader";
import GlobalLoader from "./components/GlobalLoader";
import { AdminAuthProvider } from "./hooks/useAdminAuth";
import AdminRouteGuard from "./components/AdminRouteGuard";

const HomePage = lazy(() => import("./pages/HomePage"));
const AboutPage = lazy(() => import("./pages/AboutPage"));
const SchedulePage = lazy(() => import("./pages/SchedulePage"));
const AttendeesPage = lazy(() => import("./pages/AttendeesPage"));
const RegisterPage = lazy(() => import("./pages/RegisterPage"));
const RegisterSuccessPage = lazy(() => import("./pages/RegisterSuccessPage"));
const SpeakerDetailPage = lazy(() => import("./pages/SpeakerDetailPage"));

const AdminLoginPage = lazy(() => import("./pages/admin/AdminLoginPage"));
const AdminOverviewPage = lazy(() => import("./pages/admin/AdminOverviewPage"));
const AdminEditionsPage = lazy(() => import("./pages/admin/AdminEditionsPage"));
const AdminSpeakersPage = lazy(() => import("./pages/admin/AdminSpeakersPage"));
const AdminSessionsPage = lazy(() => import("./pages/admin/AdminSessionsPage"));
const AdminLecturesPage = lazy(() => import("./pages/admin/AdminLecturesPage"));
const AdminParticipantsPage = lazy(() => import("./pages/admin/AdminParticipantsPage"));
const AdminMediaPage = lazy(() => import("./pages/admin/AdminMediaPage"));

function SuspenseFallbackBridge() {
  const { startLoading, stopLoading } = useGlobalLoader();
  const tokenRef = useRef(Symbol("suspense-chunk"));

  useEffect(() => {
    const token = tokenRef.current;
    startLoading(token, true);
    return () => stopLoading(token);
  }, [startLoading, stopLoading]);

  return null;
}

function RouteNavigationObserver() {
  const location = useLocation();
  const { startLoading, stopLoading } = useGlobalLoader();
  const tokenRef = useRef(Symbol("route-nav"));

  useEffect(() => {
    const token = tokenRef.current;
    startLoading(token, false);
    const t = setTimeout(() => stopLoading(token), 120);
    return () => {
      clearTimeout(t);
      stopLoading(token);
    };
  }, [location.pathname, startLoading, stopLoading]);

  return null;
}

export default function App() {
  return (
    <GlobalLoaderProvider>
      <GlobalLoader />
      <BrowserRouter basename={import.meta.env.BASE_URL}>
        <RouteNavigationObserver />
        <AdminAuthProvider>
          <Suspense fallback={<SuspenseFallbackBridge />}>
            <Routes>
              {/* Default (Current Edition) & Shared Public Routes */}
              <Route path="/" element={<HomePage />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/schedule" element={<SchedulePage />} />
              <Route path="/attendees" element={<AttendeesPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/register/success" element={<RegisterSuccessPage />} />
              <Route path="/speakers/:id" element={<SpeakerDetailPage />} />

              {/* Edition-Specific Public Routes (URL as Source of Truth) */}
              <Route path="/editions/:year" element={<HomePage />} />
              <Route path="/editions/:year/schedule" element={<SchedulePage />} />
              <Route path="/editions/:year/attendees" element={<AttendeesPage />} />
              <Route path="/editions/:year/register" element={<RegisterPage />} />
              <Route path="/editions/:year/register/success" element={<RegisterSuccessPage />} />
              <Route path="/editions/:year/speakers/:id" element={<SpeakerDetailPage />} />

              {/* Admin CMS Routes */}
              <Route path="/admin/login" element={<AdminLoginPage />} />
              <Route element={<AdminRouteGuard />}>
                <Route path="/admin" element={<AdminOverviewPage />} />
                <Route path="/admin/editions" element={<AdminEditionsPage />} />
                <Route path="/admin/speakers" element={<AdminSpeakersPage />} />
                <Route path="/admin/sessions" element={<AdminSessionsPage />} />
                <Route path="/admin/lectures" element={<AdminLecturesPage />} />
                <Route path="/admin/participants" element={<AdminParticipantsPage />} />
                <Route path="/admin/media" element={<AdminMediaPage />} />
              </Route>

              {/* Legacy HTML & edition URL compatibility redirects */}
              <Route path="/index.html" element={<Navigate to="/" replace />} />
              <Route path="/2025" element={<Navigate to="/editions/2025" replace />} />
              <Route path="/2025/index.html" element={<Navigate to="/editions/2025" replace />} />
              <Route path="/2025/templates/about.html" element={<Navigate to="/about?edition=2025" replace />} />
              <Route path="/2025/templates/schedule.html" element={<Navigate to="/editions/2025/schedule" replace />} />
              <Route path="/2025/templates/attendees.html" element={<Navigate to="/editions/2025/attendees" replace />} />
              <Route path="/2025/templates/regForm.html" element={<Navigate to="/editions/2025/register" replace />} />
              <Route path="/2025/templates/regSuccess.html" element={<Navigate to="/editions/2025/register/success" replace />} />
              <Route path="/2025/templates/WittenLecture.html" element={<Navigate to="/editions/2025/speakers/edward-witten" replace />} />

              <Route path="/2026" element={<Navigate to="/editions/2026" replace />} />
              <Route path="/2026/index.html" element={<Navigate to="/editions/2026" replace />} />
              <Route path="/2026/templates/about.html" element={<Navigate to="/about?edition=2026" replace />} />
              <Route path="/2026/templates/schedule.html" element={<Navigate to="/editions/2026/schedule" replace />} />
              <Route path="/2026/templates/attendees.html" element={<Navigate to="/editions/2026/attendees" replace />} />
              <Route path="/2026/templates/attendees3.html" element={<Navigate to="/editions/2026/attendees" replace />} />
              <Route path="/2026/templates/regForm.html" element={<Navigate to="/editions/2026/register" replace />} />
              <Route path="/2026/templates/regSuccess.html" element={<Navigate to="/editions/2026/register/success" replace />} />
              <Route path="/2026/templates/regSuccess2.html" element={<Navigate to="/editions/2026/register/success" replace />} />
              <Route path="/2026/templates/PranNathLecture.html" element={<Navigate to="/editions/2026/speakers/pran-nath" replace />} />
              <Route path="/2026/templates/Andrei.html" element={<Navigate to="/editions/2026/speakers/andrei-linde" replace />} />
              <Route path="/2026/templates/GerardHooftLecture.html" element={<Navigate to="/editions/2026/speakers/gerardus-t-hooft" replace />} />
              <Route path="/2026/templates/RobertWaldLecture.html" element={<Navigate to="/editions/2026/speakers/robert-m-wald" replace />} />
              <Route path="/2026/templates/kistryn.html" element={<Navigate to="/editions/2026/speakers/stanis-aw-kistryn" replace />} />
              <Route path="/2026/templates/Skibinski.html" element={<Navigate to="/editions/2026/speakers/roman-skibinski" replace />} />
              <Route path="/2026/templates/Kievsky.html" element={<Navigate to="/editions/2026/speakers/alejandro-kievsky" replace />} />

              <Route path="/templates/about.html" element={<Navigate to="/about?edition=2027" replace />} />
              <Route path="/templates/schedule.html" element={<Navigate to="/editions/2027/schedule" replace />} />
              <Route path="/templates/attendees.html" element={<Navigate to="/editions/2027/attendees" replace />} />
              <Route path="/templates/attendees3.html" element={<Navigate to="/editions/2027/attendees" replace />} />
              <Route path="/templates/regForm.html" element={<Navigate to="/editions/2027/register" replace />} />
              <Route path="/templates/regSuccess.html" element={<Navigate to="/editions/2027/register/success" replace />} />
              <Route path="/templates/regSuccess2.html" element={<Navigate to="/editions/2027/register/success" replace />} />
              <Route path="/templates/StephenShenker.html" element={<Navigate to="/editions/2027/speakers/stephen-shenker" replace />} />
              <Route path="/templates/AditiSenDe.html" element={<Navigate to="/editions/2027/speakers/aditi-sen-de" replace />} />
              <Route path="/templates/SumathiRao.html" element={<Navigate to="/editions/2027/speakers/sumathi-rao" replace />} />
              <Route path="/templates/ChristopheGrojean.html" element={<Navigate to="/editions/2027/speakers/christophe-grojean" replace />} />
              <Route path="/templates/JeffHarvey.html" element={<Navigate to="/editions/2027/speakers/jeff-harvey" replace />} />
              <Route path="/templates/RaphaelBousso.html" element={<Navigate to="/editions/2027/speakers/raphael-bousso" replace />} />
              <Route path="/templates/RamaGovindarajan.html" element={<Navigate to="/editions/2027/speakers/rama-govindarajan" replace />} />
              <Route path="/templates/SrubabatiGoswami.html" element={<Navigate to="/editions/2027/speakers/srubabati-goswami" replace />} />
              <Route path="/templates/SriramRamaswamy.html" element={<Navigate to="/editions/2027/speakers/sriram-ramaswamy" replace />} />
              <Route path="/templates/YangHuiHe.html" element={<Navigate to="/editions/2027/speakers/yang-hui-he" replace />} />
              <Route path="/templates/BobbyAcharya.html" element={<Navigate to="/editions/2027/speakers/bobby-samir-acharya" replace />} />
              <Route path="/templates/NathanSeiberg.html" element={<Navigate to="/editions/2027/speakers/nathan-seiberg" replace />} />

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </AdminAuthProvider>
      </BrowserRouter>
    </GlobalLoaderProvider>
  );
}
