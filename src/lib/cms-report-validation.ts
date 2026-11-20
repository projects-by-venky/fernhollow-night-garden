import { z } from "zod";

export const cmsCategories = [
  "Roads and potholes",
  "Water supply",
  "Drainage and sewage",
  "Garbage and sanitation",
  "Electricity and streetlights",
  "Public transport",
  "Traffic and road safety",
  "Public infrastructure",
  "Government services",
  "Environmental pollution",
  "Public health and sanitation",
  "Waterlogging and flooding",
  "Public safety",
  "Other civic issues",
] as const;

export const cmsEvidenceMimeTypes = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "video/mp4",
  "video/quicktime",
  "application/pdf",
] as const;

export const cmsReportSchema = z.object({
  title: z.string().trim().min(5, "Use at least 5 characters for the title.").max(160),
  category: z.enum(cmsCategories),
  description: z.string().trim().min(20, "Add at least 20 characters of detail.").max(5000),
  state: z.string().trim().min(2, "Enter the state or union territory.").max(100),
  district: z.string().trim().max(100),
  city: z.string().trim().max(100),
  locality: z.string().trim().max(160),
});

export const cmsTrackingCodeSchema = z
  .string()
  .trim()
  .regex(/^CMS-[A-F0-9]{24}$/i, "Enter the complete report code, for example CMS- followed by 24 letters or numbers.");

export function isAllowedCmsEvidence(file: Pick<File, "type" | "size">) {
  return cmsEvidenceMimeTypes.includes(file.type as (typeof cmsEvidenceMimeTypes)[number]) &&
    file.size > 0 && file.size <= 50 * 1024 * 1024;
}