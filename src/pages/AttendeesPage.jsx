import { useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Search } from "lucide-react";
import MainLayout from "../layouts/MainLayout";
import Loading from "../components/Loading";
import ErrorState from "../components/ErrorState";
import EditionNotFound from "../components/EditionNotFound";
import { useAsyncData } from "../hooks/useAsyncData";
import { fetchAttendeesPageData } from "../services/conferenceApi";
import "../styles/attendees.css";

function normalizeRole(position) {
  const p = (position || "").trim().toLowerCase();
  if (p === "student" || p === "faculty" || p === "postdoc") return p;
  return "other";
}

export default function AttendeesPage() {
  const { year } = useParams();
  const [selectedRole, setSelectedRole] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");

  const { data, loading, error, reload } = useAsyncData(
    () => fetchAttendeesPageData(year || null),
    [year]
  );

  const editions = data?.editions || [];
  const edition = data?.edition || null;
  const participants = data?.participants || [];
  const navLectures = data?.navLectures || [];
  const bgUrl = data?.siteAssets?.["bgFinal.jpg"];
  const invalid = data?.invalid || false;
  const activeYear = edition?.edition_year || 2027;

  const stats = useMemo(() => {
    const counts = { total: participants.length, student: 0, faculty: 0, postdoc: 0, other: 0 };
    for (const p of participants) {
      const role = normalizeRole(p.position);
      counts[role]++;
    }
    return counts;
  }, [participants]);

  const filtered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return participants.filter((p) => {
      const role = normalizeRole(p.position);
      const roleMatch = selectedRole === "all" || role === selectedRole;
      const textMatch =
        !q ||
        (p.name || "").toLowerCase().includes(q) ||
        (p.institute || "").toLowerCase().includes(q);
      return roleMatch && textMatch;
    });
  }, [participants, selectedRole, searchTerm]);

  return (
    <MainLayout
      editions={editions}
      lectures={navLectures}
      currentEdition={edition}
      activeYear={activeYear}
      backgroundUrl={bgUrl}
    >
      <div className="attendees-container">
        {loading && <Loading message="Loading participants from Supabase..." />}
        {error && <ErrorState message={error} onRetry={reload} />}
        {!loading && !error && invalid && <EditionNotFound year={year} editions={editions} />}

        {!loading && !error && !invalid && edition && (
          <>
            <div className="attendees-header-card">
              <h1>Participants ({activeYear} Edition)</h1>

              <div className="search-filter-container">
                <div className="search-bar">
                  <input
                    type="text"
                    placeholder="Search by name or institute..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    aria-label="Search participants"
                  />
                  <span className="search-btn" aria-hidden="true">
                    <Search size={18} />
                  </span>
                </div>

                <div className="filter-section">
                  <label>Edition:</label>
                  <div className="filter-buttons">
                    {editions.map((ed) => (
                      <Link
                        key={ed.edition_year}
                        to={`/editions/${ed.edition_year}/attendees`}
                        className={`filter-btn ${ed.edition_year === activeYear ? "active" : ""}`}
                        style={{ textDecoration: "none" }}
                      >
                        {ed.edition_year}
                      </Link>
                    ))}
                  </div>
                </div>

                <div className="filter-section">
                  <label>Filter by Role:</label>
                  <div className="filter-buttons">
                    <button
                      type="button"
                      className={`filter-btn ${selectedRole === "all" ? "active" : ""}`}
                      onClick={() => setSelectedRole("all")}
                    >
                      All
                    </button>
                    <button
                      type="button"
                      id="studentsbutton"
                      className={`filter-btn ${selectedRole === "student" ? "active" : ""}`}
                      onClick={() => setSelectedRole("student")}
                    >
                      Students
                    </button>
                    <button
                      type="button"
                      id="facultybutton"
                      className={`filter-btn ${selectedRole === "faculty" ? "active" : ""}`}
                      onClick={() => setSelectedRole("faculty")}
                    >
                      Faculty
                    </button>
                    <button
                      type="button"
                      id="postdocbutton"
                      className={`filter-btn ${selectedRole === "postdoc" ? "active" : ""}`}
                      onClick={() => setSelectedRole("postdoc")}
                    >
                      Postdocs
                    </button>
                    <button
                      type="button"
                      id="othersbutton"
                      className={`filter-btn ${selectedRole === "other" ? "active" : ""}`}
                      onClick={() => setSelectedRole("other")}
                    >
                      Others
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div className="stats-container">
              <div className="stat-card">
                <h3>Total Participants</h3>
                <p>{stats.total}</p>
              </div>
              <div className="stat-card">
                <h3>Students</h3>
                <p>{stats.student}</p>
              </div>
              <div className="stat-card">
                <h3>Faculty</h3>
                <p>{stats.faculty}</p>
              </div>
              <div className="stat-card">
                <h3>Postdocs</h3>
                <p>{stats.postdoc}</p>
              </div>
            </div>

            <div className="participants-table">
              <table>
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Position</th>
                    <th>Institute</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.length === 0 ? (
                    <tr>
                      <td colSpan={3} style={{ textAlign: "center" }}>
                        No matching participants found for {activeYear}.
                      </td>
                    </tr>
                  ) : (
                    filtered.map((p) => (
                      <tr key={p.id}>
                        <td>{p.name}</td>
                        <td>{p.position || "Unknown"}</td>
                        <td>{p.institute || "Unknown"}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </MainLayout>
  );
}
