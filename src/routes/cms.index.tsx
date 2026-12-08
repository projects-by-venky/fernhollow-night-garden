import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, ArrowUpRight, CheckCircle2, FilePlus2, LockKeyhole, Search, ShieldCheck } from "lucide-react";

import civicStreet from "@/assets/cms-civic-street.jpg.asset.json";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/cms/")({
  head: () => ({
    meta: [
      { title: "CMS — Civic issues, tracked together" },
      { name: "description", content: "Report civic issues in your area and follow the progress with a private report ID." },
      { property: "og:title", content: "CMS — Civic issues, tracked together" },
      { property: "og:description", content: "A civic portal for reporting local issues and tracking updates." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CmsHome,
});

function CmsHome() {
  const [publicCount, setPublicCount] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    void supabase.from("report_tracking").select("report_code", { count: "exact", head: true }).then(({ count }) => {
      if (active && count !== null) setPublicCount(count);
    });
    return () => { active = false; };
  }, []);

  return (
    <div className="cms-home">
      <section className="cms-welcome-band">
        <div className="cms-welcome-copy">
          <p className="cms-eyebrow"><span className="cms-eyebrow-rule" />CIVIC MANAGEMENT SYSTEM <span className="cms-country">INDIA</span></p>
          <h1>Civic issues,<br /><em>tracked together.</em></h1>
          <p className="cms-intro">Make a local issue visible. Share what you’ve seen, keep your evidence private, and follow each update with your report ID.</p>
          <div className="cms-welcome-actions">
            <Button asChild size="lg" className="cms-primary-button"><Link to="/cms/new-report" search={{ draft: undefined }}>Report an issue <ArrowRight size={17} aria-hidden="true" /></Link></Button>
            <Button asChild variant="outline" size="lg" className="cms-secondary-button"><Link to="/cms/track" search={{ code: undefined }}><Search size={16} aria-hidden="true" /> Track a report</Link></Button>
          </div>
          <div className="cms-privacy-note"><LockKeyhole size={15} aria-hidden="true" /><span>Your name and contact details are never shown publicly.</span></div>
        </div>
        <figure className="cms-home-photo">
          <img src={civicStreet.url} alt="A civic worker inspecting a neighborhood street in daylight" width={1536} height={1024} />
          <figcaption><span className="cms-photo-pin" />A safer street starts with being seen.</figcaption>
          <span className="cms-photo-index">01 <i /> COMMUNITY FIRST</span>
        </figure>
        <div className="cms-welcome-number" aria-hidden="true">01</div>
      </section>

      <section className="cms-overview-row" aria-label="Current portal information">
        <div className="cms-count-block">
          <span className="cms-count-label">SUBMITTED REPORTS</span>
          <strong>{publicCount === null ? "—" : publicCount.toLocaleString("en-IN")}</strong>
          <span className="cms-count-caption">{publicCount === 0 ? "No submitted reports yet" : "Available for status tracking"}</span>
        </div>
        <div className="cms-overview-divider" />
        <div className="cms-overview-text">
          <ShieldCheck size={19} aria-hidden="true" />
          <div><strong>Built around accountability.</strong><span>Status checks show only recorded status and dates. Names, descriptions, evidence, and exact locations remain private.</span></div>
        </div>
        <Link to="/cms/track" search={{ code: undefined }} className="cms-text-link">Check a report <ArrowUpRight size={15} aria-hidden="true" /></Link>
      </section>

      <section className="cms-next-steps">
        <div className="cms-section-heading">
          <div><p className="cms-eyebrow">A CLEAR WAY FORWARD</p><h2>From local concern<br />to a visible record.</h2></div>
          <p className="cms-section-note">Report details and evidence stay private. Status checks expose only a short, unlinked summary.</p>
        </div>
        <div className="cms-step-grid">
          <article className="cms-step-item"><span>01</span><div><FilePlus2 size={19} aria-hidden="true" /><h3>Tell us what happened</h3><p>Describe an issue, add its location, and attach supporting photos or documents.</p><Link to="/cms/new-report" search={{ draft: undefined }}>Start a report <ArrowRight size={14} /></Link></div></article>
          <article className="cms-step-item"><span>02</span><div><LockKeyhole size={19} aria-hidden="true" /><h3>Keep control of your evidence</h3><p>Your uploaded files stay in private storage and are visible to you.</p><Link to="/cms/auth">Create an account <ArrowRight size={14} /></Link></div></article>
          <article className="cms-step-item"><span>03</span><div><CheckCircle2 size={19} aria-hidden="true" /><h3>Follow every update</h3><p>Use your unique report code to check the latest recorded status.</p><Link to="/cms/track" search={{ code: undefined }}>Track a report <ArrowRight size={14} /></Link></div></article>
        </div>
      </section>
      <footer className="cms-footer"><span>CMS · Civic Management System</span><Link to="/">Fernhollow home <ArrowUpRight size={13} aria-hidden="true" /></Link><span>Citizen information stays private by default.</span></footer>
    </div>
  );
}