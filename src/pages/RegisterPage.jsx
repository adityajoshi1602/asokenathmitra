import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import MainLayout from "../layouts/MainLayout";
import Loading from "../components/Loading";
import ErrorState from "../components/ErrorState";
import EditionNotFound from "../components/EditionNotFound";
import { useAsyncData } from "../hooks/useAsyncData";
import {
  fetchEditionLecturesForNav,
  fetchSiteAssets,
  registerParticipant,
  resolveEdition,
} from "../services/conferenceApi";
import "../styles/register.css";

export default function RegisterPage() {
  const { year } = useParams();
  const navigate = useNavigate();

  const { data, loading, error, reload } = useAsyncData(async () => {
    const [{ editions, edition, invalid }, siteAssets] = await Promise.all([
      resolveEdition(year || null),
      fetchSiteAssets(),
    ]);
    if (invalid || !edition) {
      return { editions, edition: null, navLectures: [], siteAssets, invalid: true };
    }
    const navLectures = await fetchEditionLecturesForNav(edition.edition_year);
    return { editions, edition, navLectures, siteAssets, invalid: false };
  }, [year]);

  const editions = data?.editions || [];
  const edition = data?.edition || null;
  const navLectures = data?.navLectures || [];
  const bgUrl = data?.siteAssets?.["bgFinal.jpg"];
  const invalid = data?.invalid || false;
  const activeYear = edition?.edition_year || 2027;

  const [form, setForm] = useState({
    name: "",
    email: "",
    position: "",
    otherPosition: "",
    institute: "",
    source: "",
    otherSource: "",
    comments: "",
    website: "", // Honeypot anti-spam field
  });
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");

    if (!edition) {
      setErrorMsg("Cannot submit: invalid or unpublished conference edition.");
      return;
    }

    if (form.website.trim() !== "") {
      return;
    }

    if (!form.name.trim() || !form.email.trim() || !form.position || !form.institute.trim()) {
      setErrorMsg("Please fill in all required fields.");
      return;
    }

    const finalPosition =
      form.position === "other" && form.otherPosition.trim()
        ? form.otherPosition.trim()
        : form.position;
    const finalSource =
      form.source === "other" && form.otherSource.trim()
        ? form.otherSource.trim()
        : form.source;

    setSubmitting(true);
    try {
      await registerParticipant({
        edition_year: edition.edition_year,
        name: form.name,
        email: form.email,
        position: finalPosition,
        institute: form.institute,
        source: finalSource,
        comments: form.comments,
      });
      navigate(`/editions/${edition.edition_year}/register/success`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Registration failed. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <MainLayout
      editions={editions}
      lectures={navLectures}
      currentEdition={edition}
      activeYear={activeYear}
      backgroundUrl={bgUrl}
    >
      <div className="reg-form-wrapper">
        {loading && <Loading message="Loading registration form..." />}
        {error && <ErrorState message={error} onRetry={reload} />}
        {!loading && !error && invalid && <EditionNotFound year={year} editions={editions} />}

        {!loading && !error && !invalid && edition && (
          <form className="reg-form" onSubmit={handleSubmit}>
            <h1>{edition.edition_year} A. N. Mitra Lecture Series Registration</h1>

            {errorMsg && (
              <div className="reg-error-banner" role="alert">
                {errorMsg}
              </div>
            )}

            <div className="honeypot-field" aria-hidden="true">
              <label htmlFor="website">Website</label>
              <input
                id="website"
                name="website"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={form.website}
                onChange={handleChange}
              />
            </div>

            <div className="form-group">
              <label htmlFor="name">Name *</label>
              <input
                type="text"
                id="name"
                name="name"
                required
                value={form.name}
                onChange={handleChange}
              />
            </div>

            <div className="form-group">
              <label htmlFor="email">Email *</label>
              <input
                type="email"
                id="email"
                name="email"
                required
                value={form.email}
                onChange={handleChange}
              />
            </div>

            <div className="form-group">
              <label htmlFor="position">Position *</label>
              <select
                id="position"
                name="position"
                required
                value={form.position}
                onChange={handleChange}
              >
                <option value="">Select Position</option>
                <option value="student">Student</option>
                <option value="faculty">Faculty</option>
                <option value="postdoc">Postdoc</option>
                <option value="other">Other</option>
              </select>
              {form.position === "other" && (
                <input
                  type="text"
                  name="otherPosition"
                  placeholder="Please specify"
                  className="other-input"
                  value={form.otherPosition}
                  onChange={handleChange}
                  required
                />
              )}
            </div>

            <div className="form-group">
              <label htmlFor="institute">Institute *</label>
              <input
                type="text"
                id="institute"
                name="institute"
                required
                value={form.institute}
                onChange={handleChange}
              />
            </div>

            <div className="form-group">
              <label htmlFor="source">How did you come to know about the lecture series?</label>
              <select id="source" name="source" value={form.source} onChange={handleChange}>
                <option value="">Select Source</option>
                <option value="teachers">Teachers</option>
                <option value="friends">Friends</option>
                <option value="institute">Institute</option>
                <option value="social">Social Media</option>
                <option value="other">Other</option>
              </select>
              {form.source === "other" && (
                <input
                  type="text"
                  name="otherSource"
                  placeholder="Please specify"
                  className="other-input"
                  value={form.otherSource}
                  onChange={handleChange}
                />
              )}
            </div>

            <div className="form-group">
              <label htmlFor="comments">Comments/Suggestions</label>
              <textarea
                id="comments"
                name="comments"
                rows={4}
                value={form.comments}
                onChange={handleChange}
              />
            </div>

            <button type="submit" className="submit-btn" disabled={submitting}>
              {submitting ? "Submitting..." : `Register for ${edition.edition_year}`}
            </button>
          </form>
        )}
      </div>
    </MainLayout>
  );
}
