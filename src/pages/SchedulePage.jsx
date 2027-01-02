import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import MainLayout from "../layouts/MainLayout";
import Loading from "../components/Loading";
import ErrorState from "../components/ErrorState";
import EditionNotFound from "../components/EditionNotFound";
import { useAsyncData } from "../hooks/useAsyncData";
import { fetchScheduleData } from "../services/conferenceApi";
import "../styles/schedule.css";

function isPresent(val) {
  if (!val) return false;
  const lower = val.trim().toLowerCase();
  return lower !== "" && lower !== "n.a." && lower !== "to be announced" && lower !== "tba";
}

export default function SchedulePage() {
  const { year } = useParams();
  const location = useLocation();
  const { data, loading, error, reload } = useAsyncData(() => fetchScheduleData(year || null), [year]);
  const [activeDay, setActiveDay] = useState(1);
  const [openAbstracts, setOpenAbstracts] = useState({});

  useEffect(() => {
    if (location.hash === "#day-2") {
      setActiveDay(2);
    } else if (location.hash === "#day-1") {
      setActiveDay(1);
    }
  }, [location.hash]);

  const editions = data?.editions || [];
  const edition = data?.edition || null;
  const sessions = data?.sessions || [];
  const lectures = data?.lectures || [];
  const bgUrl = data?.siteAssets?.["bgFinal.jpg"];
  const invalid = data?.invalid || false;

  const activeYear = edition?.edition_year || 2027;

  const days = useMemo(() => {
    const dayNums = Array.from(
      new Set([...sessions.map((s) => s.day_number), ...lectures.map((l) => l.day_number)])
    ).sort((a, b) => a - b);
    return dayNums.length ? dayNums : [1, 2];
  }, [sessions, lectures]);

  const daySessions = useMemo(
    () =>
      sessions
        .filter((s) => s.day_number === activeDay)
        .sort((a, b) =>
          (a.session_name || a.session_id).localeCompare(
            b.session_name || b.session_id,
            undefined,
            { numeric: true, sensitivity: "base" }
          )
        ),
    [sessions, activeDay]
  );

  const dayLectures = useMemo(
    () => lectures.filter((l) => l.day_number === activeDay),
    [lectures, activeDay]
  );

  const groupedSchedule = useMemo(() => {
    const ungrouped = dayLectures.filter((l) => !l.session_id);
    const bySession = daySessions.map((sess) => ({
      session: sess,
      items: dayLectures.filter((l) => l.session_id === sess.session_id),
    }));
    return { ungrouped, bySession };
  }, [daySessions, dayLectures]);

  const toggleAbstract = (lectureId) => {
    setOpenAbstracts((prev) => ({ ...prev, [lectureId]: !prev[lectureId] }));
  };

  const renderLectureCard = (lec) => {
    const isInauguration = lec.title?.toLowerCase().trim() === "inauguration";
    const isCeremony =
      !isInauguration &&
      (lec.title?.toLowerCase().includes("opening remarks") ||
        lec.title?.toLowerCase().includes("felicita") ||
        lec.title?.toLowerCase().includes("vote of thanks"));
    const rawFile = lec.lecture_file_path?.trim();
    const fileHref = rawFile
      ? encodeURI(`${import.meta.env.BASE_URL}${rawFile.replace(/^\/+/, "")}`)
      : null;
    const speakerDisplayName = lec.speaker?.name || lec.speaker_name || "Speaker";
    const externalProfile = lec.speaker?.profile_url || lec.speaker_profile_url;

    return (
      <div
        key={lec.lecture_id}
        className={`schedule-card ${isInauguration ? "inauguration" : isCeremony ? "ceremony" : ""}`}
      >
        {isInauguration && <div className="inauguration-badge">Inauguration</div>}

        <div className="schedule-speaker">
          {lec.speaker_id && lec.speaker ? (
            <Link to={`/editions/${activeYear}/speakers/${lec.speaker_id}`}>
              {speakerDisplayName}
            </Link>
          ) : externalProfile ? (
            <a href={externalProfile} target="_blank" rel="noreferrer">
              {speakerDisplayName}
            </a>
          ) : (
            <span>{speakerDisplayName}</span>
          )}
        </div>

        {isInauguration && isPresent(lec.abstract) && (
          <div className="schedule-designation">{lec.abstract}</div>
        )}

        {lec.title && !isInauguration && (
          <div className="schedule-topic">
            <strong>Title: </strong>
            {lec.title}
          </div>
        )}

        {lec.date_time_raw && (
          <div className="schedule-time">
            <strong>Time: </strong>
            {lec.date_time_raw}
          </div>
        )}

        {(lec.zoom_link || lec.youtube_link || fileHref || (externalProfile && lec.speaker_id)) && (
          <div className="schedule-links">
            {lec.zoom_link && (
              <a href={lec.zoom_link} target="_blank" rel="noreferrer" className="meeting">
                Meeting Link
              </a>
            )}
            {lec.youtube_link && (
              <a href={lec.youtube_link} target="_blank" rel="noreferrer" className="youtube">
                YouTube Link
              </a>
            )}
            {fileHref && (
              <a href={fileHref} target="_blank" rel="noreferrer" download className="lecture">
                Lecture File
              </a>
            )}
            {externalProfile && lec.speaker_id && (
              <a href={externalProfile} target="_blank" rel="noreferrer" className="meeting">
                Official Profile
              </a>
            )}
          </div>
        )}

        {!isInauguration && isPresent(lec.abstract) && (
          <div className="schedule-abstract">
            <button type="button" onClick={() => toggleAbstract(lec.lecture_id)}>
              {openAbstracts[lec.lecture_id] ? "Hide Abstract" : "View Abstract"}
            </button>
            {openAbstracts[lec.lecture_id] && (
              <div className="schedule-abstract-body">
                <strong>Abstract: </strong>
                {lec.abstract}
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <MainLayout
      editions={editions}
      lectures={lectures}
      currentEdition={edition}
      activeYear={activeYear}
      backgroundUrl={bgUrl}
    >
      <div className="schedule-main-container">
        {loading && <Loading message="Loading schedule from Supabase..." />}
        {error && <ErrorState message={error} onRetry={reload} />}
        {!loading && !error && invalid && <EditionNotFound year={year} editions={editions} />}

        {!loading && !error && !invalid && edition && (
          <>
            <div className="schedule-page-header">
              <div className="schedule-title">Schedule of Talks</div>
              <div className="schedule-edition-subtitle">
                {edition.title} — {edition.dates_text}
              </div>

              <div className="day-links" style={{ marginBottom: "0.25rem" }}>
                {editions.map((ed) => (
                  <Link
                    key={ed.edition_year}
                    to={`/editions/${ed.edition_year}/schedule`}
                    className={`day-btn ${ed.edition_year === edition.edition_year ? "active" : ""}`}
                  >
                    {ed.edition_year}
                  </Link>
                ))}
              </div>

              <div className="day-links">
                {days.map((d) => (
                  <button
                    key={d}
                    type="button"
                    className={`day-btn ${activeDay === d ? "active" : ""}`}
                    onClick={() => setActiveDay(d)}
                  >
                    Day-{d} ({d === 1 ? "Apr 14" : "Apr 15"}, {edition.edition_year})
                  </button>
                ))}
              </div>
            </div>

            <div className="schedule-cards-container">
              {groupedSchedule.ungrouped.map(renderLectureCard)}

              {groupedSchedule.bySession.map(({ session, items }) => (
                <div key={session.session_id}>
                  <div className="schedule-card schedule-header">
                    <div className="date">{session.day_label || `Day-${session.day_number}`}</div>
                    {session.time_range && <div className="time-range">{session.time_range}</div>}
                    {session.session_name && <div className="session-name">{session.session_name}</div>}
                    {session.chair_name && (
                      <div className="chair-line">
                        Chair:{" "}
                        {session.chair_url ? (
                          <a href={session.chair_url} target="_blank" rel="noreferrer">
                            {session.chair_name}
                          </a>
                        ) : (
                          session.chair_name
                        )}
                      </div>
                    )}
                  </div>
                  {items.map(renderLectureCard)}
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </MainLayout>
  );
}
