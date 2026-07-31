import { countries, resources, services as homeServices } from "./home";

// One shared slug rule so homepage links and consultation preselection can
// never drift apart.
export function slugify(label: string): string {
  return label
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export type ConsultationOption = {
  slug: string;
  label: string;
};

export const destinations: ConsultationOption[] = [
  ...countries.map((label) => ({ slug: slugify(label), label })),
  { slug: "other", label: "Somewhere else" },
];

export const services: ConsultationOption[] = [
  ...homeServices.map(({ title }) => ({ slug: slugify(title), label: title })),
  { slug: "not-sure", label: "Not sure yet — help me decide" },
];

export const guides: ConsultationOption[] = resources.map(({ title }) => ({
  slug: slugify(title),
  label: title,
}));

// Contextual entries: a context can preselect the matching service.
export const contexts: Array<ConsultationOption & { service?: string }> = [
  {
    slug: "readiness",
    label: "Visa readiness review",
    service: slugify("Visa readiness review"),
  },
];

export const SUMMARY_MIN = 20;
export const SUMMARY_MAX = 600;

export function findOption(
  options: ConsultationOption[],
  slug: string | undefined,
): ConsultationOption | undefined {
  return slug ? options.find((option) => option.slug === slug) : undefined;
}
