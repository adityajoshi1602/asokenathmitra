import { Link, useParams } from "react-router-dom";
import { Check } from "lucide-react";
import MainLayout from "../layouts/MainLayout";
import { useAsyncData } from "../hooks/useAsyncData";
import {
  fetchEditionLecturesForNav,
  fetchSiteAssets,
  resolveEdition,
} from "../services/conferenceApi";
import "../styles/register.css";

export default function RegisterSuccessPage() {
  const { year } = useParams();
  const { data } = useAsyncData(async () => {
    const [{ editions, edition }, siteAssets] = await Promise.all([
      resolveEdition(year || null),
      fetchSiteAssets(),
    ]);
    const activeYear = edition?.edition_year || 2027;
    const navLectures = await fetchEditionLecturesForNav(activeYear);
    return { editions, edition, navLectures, siteAssets };
  }, [year]);

  const editions = data?.editions || [];
  const edition = data?.edition || null;
  const navLectures = data?.navLectures || [];
  const bgUrl = data?.siteAssets?.["bgFinal.jpg"];
  const activeYear = edition?.edition_year || 2027;

  return (
    <MainLayout
      editions={editions}
      lectures={navLectures}
      currentEdition={edition}
      activeYear={activeYear}
      backgroundUrl={bgUrl}
    >
      <div className="success-container">
        <div className="success-card">
          <div className="success-icon">
            <Check size={42} strokeWidth={3} />
          </div>
          <h1>Registration Successful</h1>
          <p>
            Thank you for registering for the {activeYear} A. N. Mitra Memorial Lecture Series!
          </p>
          <Link to={`/editions/${activeYear}`} className="success-button">
            Go to {activeYear} Homepage
          </Link>
        </div>
      </div>
    </MainLayout>
  );
}
