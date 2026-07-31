import { z } from "zod";
import {
  contexts,
  destinations,
  guides,
  services,
  SUMMARY_MAX,
  SUMMARY_MIN,
} from "../content/consultation";

const destinationSlugs = new Set(destinations.map((d) => d.slug));
const serviceSlugs = new Set(services.map((s) => s.slug));
const contextSlugs = new Set(contexts.map((c) => c.slug));
const guideSlugs = new Set(guides.map((g) => g.slug));

export const PHONE_PATTERN = /^\+?[0-9()\-\s]{7,20}$/;

// Shared by the client wizard and the API route so both sides always agree.
export const consultationRequestSchema = z.object({
  requestId: z.string().uuid(),
  country: z
    .string()
    .refine((value) => destinationSlugs.has(value), "Choose a destination"),
  service: z
    .string()
    .refine((value) => serviceSlugs.has(value), "Choose a service"),
  summary: z
    .string()
    .trim()
    .min(SUMMARY_MIN, `Please tell us a little more (at least ${SUMMARY_MIN} characters).`)
    .max(SUMMARY_MAX, `Please keep your summary under ${SUMMARY_MAX} characters.`),
  name: z
    .string()
    .trim()
    .min(2, "Please enter your name.")
    .max(80, "Please keep your name under 80 characters."),
  email: z
    .string()
    .trim()
    .max(120, "Please keep your email under 120 characters.")
    .email("Please enter a valid email address."),
  phone: z
    .string()
    .trim()
    .regex(PHONE_PATTERN, "Please enter a valid phone number."),
  consent: z.literal(true),
  context: z
    .string()
    .refine((value) => contextSlugs.has(value))
    .optional(),
  guide: z
    .string()
    .refine((value) => guideSlugs.has(value))
    .optional(),
});

export type ConsultationRequest = z.infer<typeof consultationRequestSchema>;
