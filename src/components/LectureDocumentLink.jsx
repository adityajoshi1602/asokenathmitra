import { useState } from "react";
import { FileText } from "lucide-react";

export function buildDocumentUrl(rawPath) {
  const clean = String(rawPath || "").trim().replace(/^\/+/, "");
  if (!clean) return null;
  if (/^https?:\/\//i.test(clean)) return clean;

  let decoded = clean;
  try {
    decoded = decodeURI(clean);
  } catch {
    decoded = clean;
  }
  const base = (import.meta.env.BASE_URL || "/").replace(/\/+$/, "");
  return `${base}/${encodeURI(decoded)}`;
}

export default function LectureDocumentLink({
  filePath,
  className = "lecture",
  showIcon = false,
  label = "Lecture File",
}) {
  const [unavailable, setUnavailable] = useState(false);
  const [checking, setChecking] = useState(false);
  const url = buildDocumentUrl(filePath);

  if (!url) return null;

  if (unavailable) {
    return (
      <span
        className={className}
        style={{ opacity: 0.65, cursor: "not-allowed", textDecoration: "none" }}
        title="Document unavailable"
      >
        Document unavailable
      </span>
    );
  }

  const handleClick = async (e) => {
    e.preventDefault();
    if (checking) return;
    setChecking(true);
    try {
      const res = await fetch(url, { method: "HEAD", redirect: "follow" });
      const ct = (res.headers.get("content-type") || "").toLowerCase();
      if (!res.ok || ct.includes("text/html")) {
        setUnavailable(true);
        return;
      }
      const filename = decodeURIComponent(url.split("/").pop() || "lecture-document");
      const a = document.createElement("a");
      a.href = url;
      a.target = "_blank";
      a.rel = "noreferrer";
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } catch {
      setUnavailable(true);
    } finally {
      setChecking(false);
    }
  };

  return (
    <a
      href={url}
      target="_blank"
      rel="noreferrer"
      download
      className={className}
      onClick={handleClick}
    >
      {showIcon && <FileText size={16} />}
      {checking ? "Checking..." : label}
    </a>
  );
}
