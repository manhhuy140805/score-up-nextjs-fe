import { redirect } from "next/navigation";

export default async function TestDetailRedirect({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const resolved = await params;
  redirect(`/test/${encodeURIComponent(resolved.id)}`);
}
