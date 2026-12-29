import { useSearchParams } from "react-router-dom";
import MainLayout from "../layouts/MainLayout";
import { useAsyncData } from "../hooks/useAsyncData";
import {
  fetchEditionLecturesForNav,
  fetchSiteAssets,
  resolveEdition,
} from "../services/conferenceApi";
import "../styles/about.css";

const REFERENCES = [
  {
    href: "https://en.wikipedia.org/wiki/Asoke_Nath_Mitra",
    label: "https://en.wikipedia.org/wiki/Asoke_Nath_Mitra",
  },
  {
    href: "https://ssbprize.gov.in/Content/Detail.aspx?AID=190",
    label: "https://ssbprize.gov.in/Content/Detail.aspx?AID=190",
  },
  {
    href: "https://www.currentscience.ac.in/Volumes/106/01/0106.pdf",
    label: "https://www.currentscience.ac.in/Volumes/106/01/0106.pdf",
  },
  {
    href: "https://www.ias.ac.in/article/fulltext/reso/029/04/0437-0437",
    label: "https://www.ias.ac.in/article/fulltext/reso/029/04/0437-0437",
  },
  {
    href: "https://nasi.org.in/fellows/mitra-asoke-nath/",
    label: "https://nasi.org.in/fellows/mitra-asoke-nath/",
  },
  {
    href: "https://fellows.ias.ac.in/profile/v/FL1972001",
    label: "https://fellows.ias.ac.in/profile/v/FL1972001",
  },
  {
    href: "https://twas.org/directory/mitra-asoke-nath",
    label: "https://twas.org/directory/mitra-asoke-nath",
  },
  {
    href: "https://scholar.google.fr/citations?user=HcqfpxMAAAAJ&hl=en",
    label: "https://scholar.google.fr/citations?user=HcqfpxMAAAAJ&hl=en",
  },
  {
    href: "https://www.facebook.com/story.php/?story_fbid=596523835608822&id=100057536316523&_rdr",
    label: "https://www.facebook.com/story.php/?story_fbid=596523835608822&id=100057536316523&_rdr",
  },
  {
    href: "https://www.youtube.com/watch?v=7OAgrcsr8TA",
    label: "Prof. A. N. Mitra's Condolence Meeting, Dept.Physics & Astrophysics, Delhi University",
  },
];

export default function AboutPage() {
  const [searchParams] = useSearchParams();
  const editionParam = searchParams.get("edition");

  const { data } = useAsyncData(async () => {
    const [{ editions, edition }, siteAssets] = await Promise.all([
      resolveEdition(editionParam),
      fetchSiteAssets(),
    ]);
    const activeYear = edition?.edition_year || 2027;
    const navLectures = await fetchEditionLecturesForNav(activeYear);
    return { editions, edition, navLectures, siteAssets };
  }, [editionParam]);

  const editions = data?.editions || [];
  const activeEdition = data?.edition || null;
  const navLectures = data?.navLectures || [];
  const bgUrl = data?.siteAssets?.["bgFinal.jpg"];

  return (
    <MainLayout
      editions={editions}
      lectures={navLectures}
      currentEdition={activeEdition}
      activeYear={activeEdition?.edition_year || 2027}
      backgroundUrl={bgUrl}
    >
      <section className="about-container">
        <div className="about-content">
          <h2>Professor Asoke Nath Mitra</h2>
          <hr className="about-divider" />
          <div id="birth-death-dates">(15 April 1929 - 26 November 2022)</div>

          <blockquote>
            <p>
              Professor Asoke Nath Mitra was a renowned physicist whose work has left a lasting impact on the
              scientific community. His research in theoretical physics has paved the way for many advancements in the
              field.
            </p>
            <p>
              Asoke Nath Mitra was born on 15 April 1929, in Rajshahi, now in Bangladesh, to Jatindra Nath and Rama
              Rani Mitra. He married Anjali Mitra (née Ghosh) in November 1956. His father, Jatindra Nath Mitra, taught
              mathematics in Ramjas College, Delhi University. Mitra too went to Ramjas College to study mathematics,
              obtaining his bachelor&apos;s degree in 1947 and M.A. in 1949. He started his work in physics in 1949, as
              a Ph.D. student working with R. C. Majumdar.
            </p>
            <p>
              After his Ph.D., Mitra went to Cornell University, where he completed a second Ph.D., working with Freeman
              Dyson and Hans Bethe. Mitra returned to India in 1955, and was appointed Reader at Aligarh Muslim
              University. He moved to Delhi University as professor in 1963, where he remained until his
              superannuation in 1994. Mitra was head of the Department of Physics and Astrophysics during 1973–75, but
              stepped down without completing his three-year term. He held visiting appointments at Indiana University
              (1962–63) and at the University of Illinois at Chicago (1986–87). He held the prestigious chair of INSA:
              INSA-Albert Einstein Research Professor during 1989–94 at the University of Delhi. He was a life-time
              emeritus professor of the university of Delhi at its department of physics and astrophysics. He has
              produced many PhD&apos;s who now occupy leading academic positions.
            </p>
          </blockquote>

          <div className="about-source-citation">
            Taken from:{" "}
            <a
              href="https://en.wikipedia.org/wiki/Asoke_Nath_Mitra"
              target="_blank"
              rel="noreferrer"
              className="ref-link"
            >
              https://en.wikipedia.org/wiki/Asoke_Nath_Mitra
            </a>
            .
          </div>

          <blockquote>
            <p>
              I am proud to count Dr. Asoke Mitra, the editor of this volume, among my students. After serving his
              apprenticeship as a field theorist at Cornell University in the USA, he chose to return home to help build
              up science in India. The choice was not easy, at a time when science in America was flourishing and rapidly
              pushing ahead, while science in India was struggling to overcome the obstacles imposed by geography and
              history. Dr. Mitra sacrificed his chance of a brilliant research career in America, in order to serve his
              country and his people. I deeply respect that choice, and I rejoice that his sacrifice was not made in
              vain. After a fruitful career as a pioneer and teacher of modern science in India, he now stands at the
              center of the vibrant scientific community that he helped to create. This volume is, among other things, a
              monument to his vision.
            </p>
          </blockquote>

          <div className="about-source-citation">
            Foreword written by Professor Freeman Dyson for{" "}
            <i>&ldquo;Quantum Field Theory: A 20th Century Profile&rdquo;</i>, edited by Professor Asoke Nath Mitra.
          </div>

          <h3 className="about-refs-heading">References</h3>
          <p>You may read more through following links.</p>

          <ol>
            {REFERENCES.map((ref) => (
              <li key={ref.href}>
                <a href={ref.href} target="_blank" rel="noreferrer" className="ref-link">
                  {ref.label}
                </a>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </MainLayout>
  );
}
