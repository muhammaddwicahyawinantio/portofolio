import { useParams } from 'react-router-dom';
import { WorksSlider } from './WorksSlider.jsx';
import { usePublicWorks } from './worksApi.js';

export function WorksPage() {
  const { slug } = useParams<{ slug?: string }>();
  const worksQuery = usePublicWorks();

  return (
    <WorksSlider
      works={worksQuery.data ?? []}
      isLoading={worksQuery.isLoading}
      isError={worksQuery.isError}
      onRetry={() => worksQuery.refetch()}
      activeSlug={slug}
    />
  );
}
