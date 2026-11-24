import { redirect } from "next/navigation";

export default async function TestDetailRedirect({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams?: Promise<{ [key: string]: string | undefined }>;
}) {
  const resolved = await params;
  const resolvedQuery = searchParams ? await searchParams : {};
  const queryParts: string[] = [];
  Object.entries(resolvedQuery).forEach(([key, val]) => {
    if (val !== undefined && val !== "") {
      queryParts.push(`${encodeURIComponent(key)}=${encodeURIComponent(val)}`);
    }
  });
  const suffix = queryParts.length > 0 ? `?${queryParts.join("&")}` : "";
  redirect(`/test/${encodeURIComponent(resolved.id)}${suffix}`);
}
