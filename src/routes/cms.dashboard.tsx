import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate, useSearch } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowRight, CalendarDays, Check, ChevronRight, CircleDot, FilePlus2, FileText, LoaderCircle, LockKeyhole, LogOut, MapPin, ShieldCheck } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useCmsAuth } from "@/lib/cms-auth";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

type CitizenReport = Tables<"reports">;

export const Route = createFileRoute("/cms/dashboard")({
  validateSearch: (search: Record<string, unknown>) => ({ submitted: typeof search["submitted"] === "string" ? search["submitted"] : undefined }),
  head: () => ({
    meta: [
      { title: "My reports — CMS Citizen Dashboard" },
      { name: "description", content: "View your private civic reports and recorded status updates." },
      { property: "og:title", content: "My reports — CMS Citizen Dashboard" },
      { property: "og:description", content: "Manage your personal civic reports securely." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CitizenDashboard,
});

function CitizenDashboard() {
  const { submitted } = useSearch({ from: "/cms/dashboard" });
  const { user, displayName, loading } = useCmsAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [reports, setReports] = useState<CitizenReport[]>([]);
  const [evidenceCount, setEvidenceCount] = useState<number | null>(null);
  const [loadingReports, setLoadingReports] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user) { setLoadingReports(false); return; }
    let active = true;
    void Promise.all([
      supabase.from("reports").select("*").eq("owner_id", user.id).order("updated_at", { ascending: false }),
      supabase.from("evidence_files").select("id", { count: "exact", head: true }).eq("owner_id", user.id),
    ]).then(([reportResult, evidenceResult]) => {
      if (!active) return;
      if (reportResult.error || evidenceResult.error) setError("We couldn’t load all your report details. Please refresh and try again.");
      setReports(reportResult.data ?? []);
      setEvidenceCount(evidenceResult.count ?? 0);
      setLoadingReports(false);
    });
    return () => { active = false; };
  }, [user]);

  const signOut = async () => {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    await navigate({ to: "/cms/auth", replace: true });
  };

  if (loading) return <div className="cms-state-panel"><LoaderCircle className="cms-spin" size={23} />Checking your account…</div>;
  if (!user) return <div className="cms-state-panel"><LockKeyhole size={27} /><h1>Your reports are private.</h1><p>Sign in to see reports and evidence saved to your account.</p><Button asChild className="cms-primary-button"><Link to="/cms/auth">Sign in or create an account <ArrowRight size={16} /></Link></Button></div>;

  const submittedCount = reports.filter((report) => report.status !== "draft").length;
  const draftCount = reports.filter((report) => report.status === "draft").length;

  return (
    <div className="cms-content-page cms-dashboard-page">
      <div className="cms-page-heading cms-dashboard-heading"><div><p className="cms-eyebrow">CITIZEN WORKSPACE</p><h1>Good to see you, {displayName.split(" ")[0] || "citizen"}.</h1><p>Your reports and updates are visible only to you.</p></div><Button type="button" variant="outline" size="sm" onClick={() => void signOut()} className="cms-signout-button"><LogOut size={15} />Sign out</Button></div>

      {submitted && <div className="cms-submitted-banner" role="status"><span><Check size={17} /></span><div><strong>Report submitted</strong><p>Your private tracking code is <code>{submitted}</code>. Save it to check the status anytime.</p></div><Button asChild variant="outline" size="sm"><Link to="/cms/track" search={{ code: submitted }}>Track report <ArrowRight size={14} /></Link></Button></div>}

      <section className="cms-dashboard-stats" aria-label="Your report totals">
        <div><span>SUBMITTED REPORTS</span><strong>{loadingReports ? "—" : submittedCount}</strong><small>Visible only to you</small></div>
        <div><span>SAVED DRAFTS</span><strong>{loadingReports ? "—" : draftCount}</strong><small>Not sent for review</small></div>
        <div><span>PRIVATE EVIDENCE</span><strong>{loadingReports || evidenceCount === null ? "—" : evidenceCount}</strong><small>Securely attached to your reports</small></div>
      </section>

      <section className="cms-dashboard-list">
        <div className="cms-list-heading"><div><p className="cms-eyebrow">YOUR RECORDS</p><h2>My reports</h2></div><Button asChild size="sm" className="cms-primary-button"><Link to="/cms/new-report" search={{ draft: undefined }}><FilePlus2 size={15} />New report</Link></Button></div>
        {error && <p className="cms-form-message cms-form-error" role="alert">{error}</p>}
        {loadingReports ? <div className="cms-dashboard-empty"><LoaderCircle className="cms-spin" />Loading your reports…</div> : reports.length === 0 ? (
          <div className="cms-dashboard-empty"><span className="cms-empty-icon"><FileText size={22} /></span><h3>No reports yet</h3><p>Your submitted reports and saved drafts will appear here.</p><Button asChild variant="outline"><Link to="/cms/new-report" search={{ draft: undefined }}>Create your first report <ArrowRight size={15} /></Link></Button></div>
        ) : (
          <div className="cms-report-list">{reports.map((report) => <article className="cms-report-row" key={report.id}><span className={`cms-report-status cms-status-${report.status}`}><CircleDot size={13} />{statusLabel(report.status)}</span><div className="cms-report-info"><strong>{report.title}</strong><span>{report.report_code} <i /> {report.category}</span></div><div className="cms-report-location"><MapPin size={14} />{[report.locality, report.city, report.state].filter(Boolean).join(", ")}</div><div className="cms-report-date"><CalendarDays size={14} />{new Date(report.updated_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</div>{report.status === "draft" ? <Link to="/cms/new-report" search={{ draft: report.id }} className="cms-draft-resume">Continue draft <ArrowRight size={14} /></Link> : <Link to="/cms/track" search={{ code: report.report_code }} className="cms-report-open" aria-label={`Track ${report.report_code}`}><ChevronRight size={19} /></Link>}</article>)}</div>
        )}
      </section>

      <div className="cms-dashboard-privacy"><ShieldCheck size={17} /><p><strong>Your identity is protected.</strong> Your name, email, exact location, and evidence are never shown in public status checks.</p><Link to="/cms/track" search={{ code: undefined }}>Track any report <ArrowRight size={14} /></Link></div>
    </div>
  );
}

function statusLabel(status: string) {
  return status.split("_").map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join(" ");
}