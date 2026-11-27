import { OrgDetailPanel } from "./org-detail-panel";

export default async function ClientDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <main className="stack">
      <OrgDetailPanel id={id} />
    </main>
  );
}
