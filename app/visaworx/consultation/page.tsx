import { redirect } from "next/navigation";
import { routes } from "../../../common/config/routes";

// Contextual entry params the consultation experience recognises. Anything
// else (including accidental personal data) is dropped from the URL.
const allowedParams = ["country", "service", "context", "guide"] as const;

export default async function ConsultationPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const query = new URLSearchParams();
  for (const key of allowedParams) {
    const value = params[key];
    if (typeof value === "string" && value.length > 0 && value.length <= 100) {
      query.set(key, value);
    }
  }
  const suffix = query.size > 0 ? `?${query.toString()}` : "";
  redirect(`${routes.home}${suffix}#consultation`);
}
