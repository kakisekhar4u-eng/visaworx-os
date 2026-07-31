import type { Metadata } from "next";
import { ConsultationPage } from "../../../features/consultation/ConsultationPage";
import {
  contexts,
  destinations,
  findOption,
  guides,
  services,
} from "../../../common/content/consultation";

export const metadata: Metadata = {
  title: "Book a Consultation | Visaworx",
  description:
    "Request a consultation with a Visaworx expert. A consultation request, not a visa application.",
};

// Contextual entry: recognised slugs preselect steps; anything invalid is
// silently ignored so hostile or stale links can never break the flow.
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const pick = (value: string | string[] | undefined) =>
    typeof value === "string" && value.length <= 100 ? value : undefined;

  return (
    <ConsultationPage
      initialCountry={findOption(destinations, pick(params.country))?.slug}
      initialService={findOption(services, pick(params.service))?.slug}
      context={findOption(contexts, pick(params.context))?.slug}
      guide={findOption(guides, pick(params.guide))?.slug}
    />
  );
}
