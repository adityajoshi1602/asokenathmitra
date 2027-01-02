import { supabase } from "./supabase";

function assertClient() {
  if (!supabase) {
    throw new Error("Supabase client is not configured. Check VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY.");
  }
  return supabase;
}

export function parseEditionYear(yearParam) {
  if (yearParam === undefined || yearParam === null || yearParam === "") return null;
  if (!/^\d{4}$/.test(String(yearParam))) return NaN;
  return Number(yearParam);
}

export async function fetchPublishedEditions() {
  const client = assertClient();
  const { data, error } = await client
    .from("editions")
    .select("*")
    .eq("is_published", true)
    .order("edition_year", { ascending: true });

  if (error) throw error;
  return data || [];
}

export async function resolveEdition(yearParam = null) {
  const editions = await fetchPublishedEditions();
  if (yearParam !== null && yearParam !== undefined && yearParam !== "") {
    const parsed = parseEditionYear(yearParam);
    if (Number.isNaN(parsed)) {
      return { editions, edition: null, invalid: true };
    }
    const matched = editions.find((e) => e.edition_year === parsed) || null;
    return { editions, edition: matched, invalid: !matched };
  }
  const current = editions.find((e) => e.is_current) || editions[editions.length - 1] || null;
  return { editions, edition: current, invalid: !current };
}

export async function fetchSiteAssets() {
  const client = assertClient();
  const { data, error } = await client
    .from("assets")
    .select("filename, category, imagekit_url")
    .eq("is_public", true)
    .in("filename", ["bgFinal.jpg", "anmitrahome1.png", "anmitra2.png", "anmPoster.png", "lecturePoster.jpeg", "3bodyAnim.gif"])
    .not("imagekit_url", "is", null);

  if (error) throw error;
  const map = {};
  for (const a of data || []) {
    if (!map[a.filename]) {
      map[a.filename] = a.imagekit_url;
    }
  }
  return map;
}

export async function fetchEditionLecturesForNav(editionYear) {
  const client = assertClient();
  const [lecturesRes, speakersRes] = await Promise.all([
    client
      .from("lectures")
      .select("lecture_id, edition_year, speaker_id, speaker_name, title, day_number, sort_order")
      .eq("edition_year", Number(editionYear))
      .eq("is_published", true)
      .order("day_number", { ascending: true })
      .order("sort_order", { ascending: true }),
    client
      .from("speakers")
      .select("speaker_id, bio")
      .contains("editions", [Number(editionYear)])
      .eq("is_published", true),
  ]);

  if (lecturesRes.error) throw lecturesRes.error;
  if (speakersRes.error) throw speakersRes.error;

  const speakerHasBio = new Set(
    (speakersRes.data || [])
      .filter((s) => s.bio && s.bio.trim().length > 0)
      .map((s) => s.speaker_id)
  );

  return (lecturesRes.data || []).map((l) => ({
    ...l,
    speaker: l.speaker_id && speakerHasBio.has(l.speaker_id) ? { speaker_id: l.speaker_id, hasBio: true } : null,
  }));
}

export async function fetchHomepageData(yearParam = null) {
  const client = assertClient();
  const { editions, edition, invalid } = await resolveEdition(yearParam);
  const siteAssets = await fetchSiteAssets();

  if (invalid || !edition) {
    return { editions, currentEdition: null, lectures: [], siteAssets, invalid: true };
  }

  const [lecturesRes, speakersRes] = await Promise.all([
    client
      .from("lectures")
      .select("*")
      .eq("edition_year", edition.edition_year)
      .eq("is_published", true)
      .order("day_number", { ascending: true })
      .order("sort_order", { ascending: true }),
    client
      .from("speakers")
      .select("speaker_id, name, profile_url, bio, image_filename, imagekit_url, editions")
      .contains("editions", [edition.edition_year])
      .eq("is_published", true),
  ]);

  if (lecturesRes.error) throw lecturesRes.error;
  if (speakersRes.error) throw speakersRes.error;

  const speakerById = new Map((speakersRes.data || []).map((s) => [s.speaker_id, s]));
  const lectures = (lecturesRes.data || []).map((lec) => ({
    ...lec,
    speaker: lec.speaker_id ? speakerById.get(lec.speaker_id) || null : null,
  }));

  return { editions, currentEdition: edition, lectures, siteAssets, invalid: false };
}

export function sortSessionsNaturally(sessions = []) {
  return [...sessions].sort((a, b) => {
    if (a.edition_year !== b.edition_year) {
      return a.edition_year - b.edition_year;
    }
    if (a.day_number !== b.day_number) {
      return a.day_number - b.day_number;
    }
    return (a.session_name || a.session_id || "").localeCompare(
      b.session_name || b.session_id || "",
      undefined,
      { numeric: true, sensitivity: "base" }
    );
  });
}

export async function fetchScheduleData(yearParam = null) {
  const client = assertClient();
  const { editions, edition, invalid } = await resolveEdition(yearParam);
  const siteAssets = await fetchSiteAssets();

  if (invalid || !edition) {
    return { editions, edition: null, sessions: [], lectures: [], siteAssets, invalid: true };
  }

  const [sessionsRes, lecturesRes, speakersRes] = await Promise.all([
    client
      .from("sessions")
      .select("*")
      .eq("edition_year", edition.edition_year)
      .eq("is_published", true)
      .order("day_number", { ascending: true })
      .order("session_id", { ascending: true }),
    client
      .from("lectures")
      .select("*")
      .eq("edition_year", edition.edition_year)
      .eq("is_published", true)
      .order("day_number", { ascending: true })
      .order("sort_order", { ascending: true }),
    client
      .from("speakers")
      .select("speaker_id, name, profile_url, imagekit_url, editions")
      .contains("editions", [edition.edition_year])
      .eq("is_published", true),
  ]);

  if (sessionsRes.error) throw sessionsRes.error;
  if (lecturesRes.error) throw lecturesRes.error;
  if (speakersRes.error) throw speakersRes.error;

  const speakerById = new Map((speakersRes.data || []).map((s) => [s.speaker_id, s]));
  const lectures = (lecturesRes.data || []).map((lec) => ({
    ...lec,
    speaker: lec.speaker_id ? speakerById.get(lec.speaker_id) || null : null,
  }));

  return {
    editions,
    edition,
    sessions: sortSessionsNaturally(sessionsRes.data || []),
    lectures,
    siteAssets,
    invalid: false,
  };
}

export async function fetchSpeakerByEdition(speakerId, yearParam = null) {
  const client = assertClient();
  const { editions, edition, invalid } = await resolveEdition(yearParam);
  const siteAssets = await fetchSiteAssets();

  if (invalid || !edition) {
    return { editions, edition: null, siteAssets, speaker: null, lectures: [], navLectures: [], invalidEdition: true };
  }

  const [speakerRes, lecturesRes, navLectures] = await Promise.all([
    client
      .from("speakers")
      .select("*")
      .eq("speaker_id", speakerId)
      .contains("editions", [edition.edition_year])
      .eq("is_published", true)
      .maybeSingle(),
    client
      .from("lectures")
      .select("*")
      .eq("speaker_id", speakerId)
      .eq("edition_year", edition.edition_year)
      .eq("is_published", true)
      .order("day_number", { ascending: true })
      .order("sort_order", { ascending: true }),
    fetchEditionLecturesForNav(edition.edition_year),
  ]);

  if (speakerRes.error) throw speakerRes.error;
  if (lecturesRes.error) throw lecturesRes.error;

  return {
    editions,
    edition,
    siteAssets,
    speaker: speakerRes.data,
    lectures: lecturesRes.data || [],
    navLectures,
    invalidEdition: false,
  };
}

export async function fetchAttendeesPageData(yearParam = null) {
  const client = assertClient();
  const { editions, edition, invalid } = await resolveEdition(yearParam);
  const siteAssets = await fetchSiteAssets();

  if (invalid || !edition) {
    return { editions, edition: null, participants: [], navLectures: [], siteAssets, invalid: true };
  }

  const [partRes, navLectures] = await Promise.all([
    client
      .from("public_participants")
      .select("id, edition_year, name, position, institute, domain, created_at")
      .eq("edition_year", edition.edition_year)
      .order("created_at", { ascending: true }),
    fetchEditionLecturesForNav(edition.edition_year),
  ]);

  if (partRes.error) throw partRes.error;

  return {
    editions,
    edition,
    participants: partRes.data || [],
    navLectures,
    siteAssets,
    invalid: false,
  };
}

export async function registerParticipant(payload) {
  const client = assertClient();
  const targetYear = Number(payload.edition_year);

  const { data: validEdition, error: edErr } = await client
    .from("editions")
    .select("edition_year")
    .eq("edition_year", targetYear)
    .eq("is_published", true)
    .maybeSingle();

  if (edErr) throw edErr;
  if (!validEdition) {
    throw new Error(`Registration is unavailable: edition ${payload.edition_year} is invalid or unpublished.`);
  }

  const { error } = await client.from("participants").insert({
    edition_year: validEdition.edition_year,
    name: payload.name.trim(),
    email: payload.email.trim(),
    position: payload.position.trim(),
    institute: payload.institute.trim(),
    domain: payload.domain?.trim() || null,
    source: payload.source?.trim() || null,
    comments: payload.comments?.trim() || null,
  });

  if (error) throw error;
  return { ok: true };
}
