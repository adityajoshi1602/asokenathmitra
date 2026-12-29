import Navbar from "../components/Navbar";
import Footer from "../components/Footer";

const FALLBACK_BG = "https://ik.imagekit.io/6y4xbkp25/anmitra/background/bgFinal.jpg";

export default function MainLayout({
  children,
  editions = [],
  lectures = [],
  currentEdition = null,
  activeYear = null,
  backgroundUrl = FALLBACK_BG,
}) {
  const resolvedYear = activeYear || currentEdition?.edition_year || 2027;

  return (
    <div className="app-shell">
      <div className="bg-color-layer" />
      <div
        className="background"
        style={{ backgroundImage: `url("${backgroundUrl}")` }}
      />

      <Navbar
        editions={editions}
        lectures={lectures}
        currentYear={resolvedYear}
      />

      <main className="app-main">{children}</main>

      <Footer
        credits={currentEdition?.credits}
        contactEmail={currentEdition?.contact_email}
      />
    </div>
  );
}
