import { useCallback, useEffect, useState, type FormEvent } from "react";
import { createFileRoute, Link, useSearch } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, CalendarDays, CircleDot, FileSearch, LockKeyhole, MapPin, Search, ShieldCheck } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { cmsTrackingCodeSchema } from "@/lib/cms-report-validation";

type TrackingRecord = Tables<"report_tracking">;
export const Route = createFileRoute("/cms/track")({
  validateSearch: (search: Record<string, unknown>) => ({ code: typeof search["code"] === "string" ? search["code"] : undefined }),
  head: () => ({
    meta: [
      { title: "Track a report — CMS" },
      { name: "description", content: "Check a civic report’s current recorded status using its private report code." },
      { property: "og:title", content: "Track a report — CMS" },
      { property: "og:description", content: "Check report status without revealing personal details." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: TrackReportPage,
});

function TrackReportPage() {
  const { code: searchCode } = useSearch({ from: "/cms/track" });
  const [code, setCode] = useState(searchCode ?? "");
  const [record, setRecord] = useState<TrackingRecord | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [searched, setSearched] = useState(false);

  const performLookup = useCallback(async (candidate: string) => {
    setRecord(null);
    setError("");
    setSearched(false);
    const parsed = cmsTrackingCodeSchema.safeParse(candidate);
    if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? "Enter a valid report code."); return; }
    setBusy(true);
    const { data, error: queryError } = await supabase.from("report_tracking").select("report_code,status,created_at,updated_at").eq("report_code", parsed.data.toUpperCase()).maybeSingle();
    setBusy(false);
    setSearched(true);
    if (queryError) { setError("We couldn’t check that report right now. Please try again."); return; }
    if (!data) { setError("We couldn’t find a submitted report with that code. Check the code and try again."); return; }
    setRecord(data);
  }, []);

  useEffect(() => {
    if (!searchCode) return;
    const normalizedCode = searchCode.toUpperCase();
    setCode(normalizedCode);
    void performLookup(normalizedCode);
  }, [performLookup, searchCode]);

  const lookup = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void performLookup(code);
  };

  return (
    <div className="cms-content-page cms-track-page">
      <Link to="/cms" className="cms-back-link"><ArrowLeft size={15} /> Back to overview</Link>
      <div className="cms-track-intro"><span className="cms-track-icon"><FileSearch size={25} /></span><p className="cms-eyebrow">REPORT STATUS</p><h1>Follow the record.</h1><p>Enter your unique report code to see its current status and last recorded update.</p></div>
      <form onSubmit={(event) => void lookup(event)} className="cms-track-form">
        <div className="cms-field"><Label htmlFor="tracking-code">Report code</Label><div className="cms-track-input-wrap"><Input id="tracking-code" autoComplete="off" maxLength={28} value={code} onChange={(event) => setCode(event.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, ""))} placeholder="CMS-XXXXXXXXXXXXXXXXXXXXXXXX" /><Button type="submit" disabled={busy} className="cms-primary-button">{busy ? "Checking…" : "Check status"}<Search size={15} /></Button></div><span className="cms-field-hint">The code was shown after submission and is available in your dashboard.</span></div>
      </form>

      {error && <div className={`cms-track-result cms-track-result-error${searched ? " cms-track-result-searched" : ""}`} role={searched ? "status" : "alert"}><span><FileSearch size={19} /></span><div><strong>{searched ? "No report found" : "Check your report code"}</strong><p>{error}</p></div></div>}
      {record && <section className="cms-track-result cms-track-result-found" aria-live="polite"><span className="cms-track-result-symbol"><CircleDot size={20} /></span><div className="cms-track-result-main"><p className="cms-eyebrow">CURRENT RECORDED STATUS</p><h2>{statusLabel(record.status ?? "submitted")}</h2><p className="cms-tracking-id">{record.report_code}</p><div className="cms-track-dates"><span><CalendarDays size={14} />Submitted {formatDate(record.created_at)}</span><span><CalendarDays size={14} />Last update {formatDate(record.updated_at)}</span></div></div></section>}

      <div className="cms-track-boundary"><ShieldCheck size={17} /><p><strong>Private details stay private.</strong> Status lookup does not reveal the reporter’s name, description, evidence, or precise location.</p></div>
      <div className="cms-track-owner-link"><LockKeyhole size={15} /><span>For your full report details and private files, </span><Link to="/cms/dashboard" search={{ submitted: undefined }}>sign in to your dashboard <ArrowRight size={13} /></Link></div>
      <div className="cms-status-guide"><h2>What statuses mean</h2><div><span>Submitted</span><p>Your report was received. Statuses reflect recorded activity, not independent verification.</p></div><div><span>Under review</span><p>A review has been recorded. No finding is implied by this status alone.</p></div><div><span>Resolved</span><p>A resolution status is recorded. This is not by itself proof of independent verification.</p></div></div>
      <div className="cms-track-cta"><span><MapPin size={16} />Not submitted a report yet?</span><Button asChild variant="outline" size="sm"><Link to="/cms/new-report" search={{ draft: undefined }}>Report an issue <ArrowRight size={14} /></Link></Button></div>
    </div>
  );
}

function formatDate(value: string | null) {
  if (!value) return "Not available";
  return new Date(value).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
}

function statusLabel(status: string) {
  return status.split("_").map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join(" ");
}