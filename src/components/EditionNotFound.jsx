import { Link } from "react-router-dom";

export default function EditionNotFound({ year, editions = [] }) {
  return (
    <div className="placeholder-panel" role="alert">
      <h1>Edition Unavailable</h1>
      <p>
        {year
          ? `The requested edition "${year}" does not exist or is not currently published.`
          : "The requested conference edition could not be found."}
      </p>
      {editions.length > 0 && (
        <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap", marginTop: "1rem" }}>
          {editions.map((ed) => (
            <Link
              key={ed.edition_year}
              to={`/editions/${ed.edition_year}`}
              style={{
                background: "#ffffff",
                color: "#1c091d",
                padding: "0.5rem 1rem",
                borderRadius: "999px",
                textDecoration: "none",
                fontWeight: "bold",
              }}
            >
              Go to {ed.edition_year} Edition
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
