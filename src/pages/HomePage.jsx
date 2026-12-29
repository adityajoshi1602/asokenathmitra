import { Link, useParams } from "react-router-dom";
import MainLayout from "../layouts/MainLayout";
import Loading from "../components/Loading";
import ErrorState from "../components/ErrorState";
import EditionNotFound from "../components/EditionNotFound";
import SpeakerLectureCard from "../components/SpeakerLectureCard";
import { useAsyncData } from "../hooks/useAsyncData";
import { fetchHomepageData } from "../services/conferenceApi";
import "../styles/home.css";

const FALLBACK_HERO_IMG = "https://ik.imagekit.io/6y4xbkp25/anmitra/image/anmitrahome1.png";
const FALLBACK_MOBILE_PORTRAIT = "https://ik.imagekit.io/6y4xbkp25/anmitra/image/anmitra2.png";

export default function HomePage() {
  const { year } = useParams();
  const { data, loading, error, reload } = useAsyncData(() => fetchHomepageData(year || null), [year]);

  const editions = data?.editions || [];
  const currentEdition = data?.currentEdition || null;
  const lectures = data?.lectures || [];
  const siteAssets = data?.siteAssets || {};
  const invalid = data?.invalid || false;

  const heroImage = siteAssets["anmitrahome1.png"] || FALLBACK_HERO_IMG;
  const mobilePortrait = siteAssets["anmitra2.png"] || FALLBACK_MOBILE_PORTRAIT;
  const bgImage = siteAssets["bgFinal.jpg"];

  const activeYear = currentEdition?.edition_year || 2027;
  const schedulePath = `/editions/${activeYear}/schedule`;

  // Homepage features speakers with portraits or dedicated lecture pages for THIS edition only
  const featuredLectures = lectures.filter(
    (lec) => lec.speaker?.imagekit_url || lec.lecture_page_path
  );

  return (
    <MainLayout
      editions={editions}
      lectures={lectures}
      currentEdition={currentEdition}
      activeYear={activeYear}
      backgroundUrl={bgImage}
    >
      {loading && <Loading message="Loading conference edition from Supabase..." />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {!loading && !error && invalid && <EditionNotFound year={year} editions={editions} />}

      {!loading && !error && !invalid && currentEdition && (
        <>
          {/* Desktop Hero */}
          <div className="hero anmitra-desktop" id="anmitra-desktop">
            <div
              className="biggerContainer-desktop"
              style={{ backgroundImage: `url("${heroImage}")` }}
            >
              <div className="hero-text" id="anmitra-text-desktop">
                <h1 id="anmitra-header-desktop">{currentEdition.title}</h1>
                <p id="about-anmseries-desktop">{currentEdition.hero_description}</p>
                <div className="date-and-buttons-desktop">
                  <p id="date-event-desktop">{currentEdition.dates_text}</p>
                  <div style={{ width: "6vw", display: "inline-flex" }} />
                  <div className="buttons">
                    <a href="#lecture-cards" className="type2" id="lecture-button">
                      Lectures
                    </a>
                    <Link to={schedulePath} className="type2">
                      Schedule
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Mobile Hero */}
          <div className="hero anmitra-mobile">
            <div className="biggerContainer-mobile">
              <div
                id="fillerbox-mobile"
                style={{ backgroundImage: `url("${mobilePortrait}")` }}
                aria-label="Professor Asoke Nath Mitra"
              />
              <div className="hero-text">
                <h1>{currentEdition.title}</h1>
                <p id="about-anmseries-mobile">{currentEdition.hero_description}</p>
                <p id="date-event-mobile">{currentEdition.dates_text}</p>
                <div className="buttons">
                  <a href="#lecture-cards" className="type2">
                    Lectures
                  </a>
                  <Link to={schedulePath} className="type2">
                    Schedule
                  </Link>
                </div>
              </div>
            </div>
          </div>

          {/* Featured Speaker Lecture Cards */}
          <section id="lecture-cards" aria-label={`Featured Lectures (${activeYear})`}>
            {featuredLectures.map((lecture) => (
              <SpeakerLectureCard
                key={lecture.lecture_id}
                lecture={lecture}
                editionYear={activeYear}
              />
            ))}
          </section>
        </>
      )}
    </MainLayout>
  );
}
