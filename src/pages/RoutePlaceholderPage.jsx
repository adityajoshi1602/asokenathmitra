import { Link, useParams } from "react-router-dom";
import MainLayout from "../layouts/MainLayout";
import PageContainer from "../components/PageContainer";
import { useAsyncData } from "../hooks/useAsyncData";
import { fetchPublishedEditions } from "../services/conferenceApi";

export default function RoutePlaceholderPage({ title, description }) {
  const { year } = useParams();
  const { data: editions = [] } = useAsyncData(() => fetchPublishedEditions(), []);
  const currentEdition = editions?.find((e) => e.is_current) || editions?.[editions.length - 1] || null;

  return (
    <MainLayout editions={editions || []} currentEdition={currentEdition}>
      <PageContainer>
        <div className="placeholder-panel">
          <h1>{year ? `${title} (${year})` : title}</h1>
          <p>{description}</p>
          <Link to="/" style={{ color: "rgb(233, 190, 0)" }}>
            Back to Homepage
          </Link>
        </div>
      </PageContainer>
    </MainLayout>
  );
}
