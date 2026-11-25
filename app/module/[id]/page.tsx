import { redirect } from "next/navigation";

export default async function ModuleRedirect({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams?: Promise<{ mode?: string; [key: string]: string | undefined }>;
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

  if (
    resolvedQuery.mode === "flashcard" ||
    resolvedQuery.mode === "match" ||
    resolvedQuery.mode === "quiz" ||
    resolvedQuery.mode === "test"
  ) {
    redirect(`/exam/${encodeURIComponent(resolved.id)}${suffix}`);
  }

  if (resolvedQuery.mode === "learn") {
    redirect(`/test/${encodeURIComponent(resolved.id)}/learn${suffix}`);
  }

  if (resolvedQuery.mode === "reading") {
    redirect(`/test/${encodeURIComponent(resolved.id)}/reading${suffix}`);
  }

  redirect(`/test/${encodeURIComponent(resolved.id)}${suffix}`);
}
