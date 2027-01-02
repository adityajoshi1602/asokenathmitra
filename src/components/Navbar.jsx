import { useState } from "react";
import { Link } from "react-router-dom";
import { ChevronDown, Menu, X } from "lucide-react";
import "../styles/navbar.css";

export default function Navbar({ editions = [], lectures = [], currentYear = 2027 }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [editionsOpen, setEditionsOpen] = useState(false);
  const [scheduleOpen, setScheduleOpen] = useState(false);

  const editionPrefix = `/editions/${currentYear}`;

  const featuredLectures = lectures.filter(
    (l) =>
      l.speaker_id &&
      l.title &&
      l.title.toLowerCase() !== "opening remarks" &&
      (l.speaker?.bio?.trim() || l.speaker?.hasBio)
  );

  const closeMobile = () => {
    setMobileOpen(false);
    setEditionsOpen(false);
    setScheduleOpen(false);
  };

  return (
    <>
      {/* Mobile Navbar */}
      <div className="mobile-topnav">
        <div className="mobile-topnav-bar">
          <b className="mobile-nav-header">A. N. Mitra Memorial ({currentYear})</b>
          <button
            type="button"
            className="mobile-icon"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
            <span>Menu</span>
          </button>
        </div>

        {mobileOpen && (
          <div id="mobile-myLinks" style={{ display: "block" }}>
            <Link to={editionPrefix} onClick={closeMobile}>
              Home
            </Link>
            <Link to={`/about?edition=${currentYear}`} onClick={closeMobile}>
              Prof. A. N. Mitra
            </Link>

            <button
              type="button"
              className="mobile-dropdown-btn"
              onClick={() => setEditionsOpen((p) => !p)}
            >
              Editions <ChevronDown size={16} style={{ verticalAlign: "middle" }} />
            </button>
            <div className={`mobile-dropdown-container ${editionsOpen ? "open" : ""}`}>
              {editions.map((ed) => (
                <Link
                  key={ed.edition_year}
                  to={`/editions/${ed.edition_year}`}
                  onClick={closeMobile}
                >
                  {ed.edition_year} (Edition {ed.edition_number})
                </Link>
              ))}
            </div>

            <button
              type="button"
              className="mobile-dropdown-btn"
              onClick={() => setScheduleOpen((p) => !p)}
            >
              Schedule <ChevronDown size={16} style={{ verticalAlign: "middle" }} />
            </button>
            <div className={`mobile-dropdown-container ${scheduleOpen ? "open" : ""}`}>
              <Link to={`${editionPrefix}/schedule#day-1`} onClick={closeMobile}>
                Day 1
              </Link>
              <Link to={`${editionPrefix}/schedule#day-2`} onClick={closeMobile}>
                Day 2
              </Link>
              {featuredLectures.map((lec) => (
                <Link
                  key={lec.lecture_id}
                  to={`${editionPrefix}/speakers/${lec.speaker_id}`}
                  onClick={closeMobile}
                >
                  {lec.speaker_name}&apos;s Lecture
                </Link>
              ))}
            </div>

            <Link to={`${editionPrefix}/attendees`} onClick={closeMobile}>
              Attendees
            </Link>
            <Link to={`${editionPrefix}/register`} onClick={closeMobile}>
              Register
            </Link>
          </div>
        )}
      </div>

      {/* Desktop Navbar */}
      <nav className="navbar">
        <div className="nav-links">
          <Link to={editionPrefix} className="nav-item">
            Home
          </Link>
          <Link to={`/about?edition=${currentYear}`} className="nav-item">
            Prof. A. N. Mitra
          </Link>
        </div>

        <div className="nav-right">
          <div className="dropdown">
            <div className="dropbtn">
              Editions ({currentYear}) <ChevronDown size={16} />
            </div>
            <div className="dropdown-content">
              {editions.map((ed) => (
                <Link
                  key={ed.edition_year}
                  to={`/editions/${ed.edition_year}`}
                >
                  {ed.edition_year} (Edition {ed.edition_number})
                </Link>
              ))}
            </div>
          </div>

          <div className="dropdown">
            <div className="dropbtn">
              Schedule <ChevronDown size={16} />
            </div>
            <div className="dropdown-content dropdown-right">
              <Link to={`${editionPrefix}/schedule#day-1`}>Day 1</Link>
              <Link to={`${editionPrefix}/schedule#day-2`}>Day 2</Link>
              {featuredLectures.map((lec) => (
                <Link key={lec.lecture_id} to={`${editionPrefix}/speakers/${lec.speaker_id}`}>
                  {lec.speaker_name}&apos;s Lecture
                </Link>
              ))}
            </div>
          </div>

          <Link to={`${editionPrefix}/attendees`} className="nav-item">
            Attendees
          </Link>
          <Link to={`${editionPrefix}/register`} className="register-btn">
            Register
          </Link>
        </div>
      </nav>
    </>
  );
}
