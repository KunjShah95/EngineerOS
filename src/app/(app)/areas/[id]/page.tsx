import { AreaDetailPage } from "@/components/life/AreaDetailPage";

export const metadata = { title: "Area" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <AreaDetailPage areaId={id} />;
}
