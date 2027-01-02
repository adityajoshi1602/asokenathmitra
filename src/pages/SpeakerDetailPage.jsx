import { Link, useParams } from "react-router-dom";
import { ExternalLink, FileText, Video } from "lucide-react";
import MainLayout from "../layouts/MainLayout";
import Loading from "../components/Loading";
import ErrorState from "../components/ErrorState";
import EditionNotFound from "../components/EditionNotFound";
import { useAsyncData } from "../hooks/useAsyncData";
import { fetchSpeakerByEdition } from "../services/conferenceApi";
import "../styles/speaker.css";

function isMeaningful(text) {
  if (!text) return false;
  const lower = text.trim().toLowerCase();
  return lower !== "" && lower !== "n.a." && lower !== "to be announced" && lower !== "tba";
}

export default function SpeakerDetailPage() {
  const { id, year } = useParams();
  const { data, loading, error, reload } = useAsyncData(
    () => fetchSpeakerByEdition(id, year || null),
    [id, year]
  );

  const editions = data?.editions || [];
  const edition = data?.edition || null;
  const speaker = data?.speaker;
  const lectures = data?.lectures || [];
  const navLectures = data?.navLectures || [];
  const bgUrl = data?.siteAssets?.["bgFinal.jpg"];
  const invalidEdition = data?.invalidEdition || false;
  const activeYear = edition?.edition_year || 2027;
  const primaryLecture = lectures[0] || null;

  return (
    <MainLayout
      editions={editions}
      lectures={navLectures}
      currentEdition={edition}
      activeYear={activeYear}
      backgroundUrl={bgUrl}
    >
      {loading && <Loading message="Loading speaker profile..." />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {!loading && !error && invalidEdition && <EditionNotFound year={year} editions={editions} />}

      {!loading && !error && !invalidEdition && !speaker && (
        <div className="speaker-hero-card">
          <h2>Speaker Not Found in {activeYear} Edition</h2>
          <p>
            No published speaker profile matched &ldquo;{id}&rdquo; for the {activeYear} edition.
          </p>
          <div style={{ display: "flex", gap: "1rem", marginTop: "0.75rem" }}>
            <Link to={`/editions/${activeYear}`} style={{ color: "rgb(233, 190, 0)" }}>
              Return to {activeYear} Homepage
            </Link>
            <Link to={`/editions/${activeYear}/schedule`} style={{ color: "rgb(0, 190, 181)" }}>
              View {activeYear} Schedule
            </Link>
          </div>
        </div>
      )}

      {!loading && !error && !invalidEdition && speaker && (
        <div className="speaker-hero-card">
          <div className="speaker-portrait-block">
            {speaker.imagekit_url && (
              <img src={speaker.imagekit_url} alt={`Professor ${speaker.name}`} />
            )}
            <hr className="speaker-line" />
            {primaryLecture?.date_time_raw && (
              <div className="speaker-date-time">
                <h4>Date &amp; Time:</h4>
                <span>{primaryLecture.date_time_raw}</span>
              </div>
            )}
          </div>

          <div className="speaker-body">
            <h3>{primaryLecture?.title || "Lecture Details"}</h3>
            <div id="author-name">
              {speaker.name}
              {speaker.profile_url && (
                <>
                  {" "}
                  —{" "}
                  <a
                    href={speaker.profile_url}
                    target="_blank"
                    rel="noreferrer"
                    style={{ color: "#ffd000" }}
                  >
                    Profile <ExternalLink size={14} style={{ verticalAlign: "middle" }} />
                  </a>
                </>
              )}
            </div>

            <hr className="speaker-purple-line" />

            <h4>About the speaker</h4>
            {speaker.bio ? (
              speaker.bio.split(/\n\n+/).map((para, idx) => <p key={idx}>{para}</p>)
            ) : (
              <p>Biography not available in the historical archive.</p>
            )}

            {lectures.map((lec) => {
              const rawFile = lec.lecture_file_path?.trim();
              const fileHref = rawFile
                ? encodeURI(`${import.meta.env.BASE_URL}${rawFile.replace(/^\/+/, "")}`)
                : null;
              return (
                <div key={lec.lecture_id} className="speaker-lecture-box">
                  <h4>
                    Edition {lec.edition_year}: {lec.title || "To be announced"}
                  </h4>
                  {lec.date_time_raw && (
                    <p>
                      <strong>Date &amp; Time:</strong> {lec.date_time_raw}
                    </p>
                  )}
                  <p>
                    <strong>Abstract:</strong>{" "}
                    {isMeaningful(lec.abstract) ? lec.abstract : "To be announced"}
                  </p>

                  <div className="speaker-doc-links">
                    {fileHref && (
                      <a href={fileHref} target="_blank" rel="noreferrer" download>
                        <FileText size={16} /> Lecture File
                      </a>
                    )}
                    {lec.youtube_link && (
                      <a href={lec.youtube_link} target="_blank" rel="noreferrer" className="yt">
                        <Video size={16} /> YouTube Recording
                      </a>
                    )}
                    <Link
                      to={`/editions/${activeYear}/schedule`}
                      style={{ background: "#e7f3ff", color: "#0056b3" }}
                    >
                      View {activeYear} Schedule
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </MainLayout>
  );
}
