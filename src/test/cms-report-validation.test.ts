import { describe, expect, it } from "vitest";

import { cmsCategories, cmsReportSchema, cmsTrackingCodeSchema, isAllowedCmsEvidence } from "@/lib/cms-report-validation";

describe("CMS Phase 1 form rules", () => {
  it("includes the 14 citizen issue categories from the civic brief", () => {
    expect(cmsCategories).toHaveLength(14);
    expect(cmsCategories).toContain("Roads and potholes");
    expect(cmsCategories).toContain("Other civic issues");
  });

  it("requires report titles to have 5–160 characters", () => {
    const base = { category: cmsCategories[0], description: "A description that is at least twenty characters.", state: "Maharashtra", district: "Pune", city: "Pune", locality: "" };
    expect(cmsReportSchema.safeParse({ ...base, title: "1234" }).success).toBe(false);
    expect(cmsReportSchema.safeParse({ ...base, title: "12345" }).success).toBe(true);
    expect(cmsReportSchema.safeParse({ ...base, title: "x".repeat(161) }).success).toBe(false);
  });

  it("requires report descriptions to have 20–5000 characters", () => {
    const base = { title: "Pothole on public road", category: cmsCategories[0], state: "Maharashtra", district: "Pune", city: "Pune", locality: "" };
    expect(cmsReportSchema.safeParse({ ...base, description: "x".repeat(19) }).success).toBe(false);
    expect(cmsReportSchema.safeParse({ ...base, description: "x".repeat(20) }).success).toBe(true);
    expect(cmsReportSchema.safeParse({ ...base, description: "x".repeat(5001) }).success).toBe(false);
  });

  it("accepts only the supported file types up to 50 MB", () => {
    expect(isAllowedCmsEvidence({ type: "image/jpeg", size: 50 * 1024 * 1024 })).toBe(true);
    expect(isAllowedCmsEvidence({ type: "application/pdf", size: 50 * 1024 * 1024 + 1 })).toBe(false);
    expect(isAllowedCmsEvidence({ type: "application/zip", size: 100 })).toBe(false);
  });

  it("accepts only complete 24-character hexadecimal report codes", () => {
    expect(cmsTrackingCodeSchema.safeParse("CMS-0123456789ABCDEF01234567").success).toBe(true);
    expect(cmsTrackingCodeSchema.safeParse("CMS-ABC123").success).toBe(false);
    expect(cmsTrackingCodeSchema.safeParse("CMS-0123456789ABCDEF0123456Z").success).toBe(false);
  });
});