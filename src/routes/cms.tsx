import { createFileRoute, Link, Outlet } from "@tanstack/react-router";
import { ArrowUpRight, ClipboardList, Compass, FilePlus2, Landmark } from "lucide-react";

import { CmsAuthProvider, useCmsAuth } from "@/lib/cms-auth";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/cms")({
  head: () => ({
    meta: [
      { title: "CMS Civic Management System — India" },
      {
        name: "description",
        content: "Report civic issues, follow your submissions, and check report status through the CMS civic portal.",
      },
      { property: "og:title", content: "CMS Civic Management System — India" },
      {
        property: "og:description",
        content: "A civic portal for reporting local issues and tracking updates.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=DM+Serif+Display&display=swap",
      },
    ],
  }),
  component: CmsLayout,
});

function CmsLayout() {
  return (
    <CmsAuthProvider>
      <CmsShell />
    </CmsAuthProvider>
  );
}

function CmsShell() {
  const { user, displayName, loading } = useCmsAuth();

  return (
    <div className="cms-app">
      <header className="cms-topbar">
        <Link to="/cms" className="cms-brand" aria-label="CMS home">
          <span className="cms-brand-mark"><Landmark size={20} aria-hidden="true" /></span>
          <span><strong>CMS</strong><small>Civic Management System</small></span>
        </Link>
        <nav className="cms-topnav" aria-label="Main navigation">
          <Link to="/cms" activeOptions={{ exact: true }}>Overview</Link>
          <Link to="/cms/track" search={{ code: undefined }}>Track a report</Link>
        </nav>
        <div className="cms-top-actions">
          {loading ? (
            <span className="cms-session-loading" aria-label="Checking account" />
          ) : user ? (
            <Link to="/cms/dashboard" search={{ submitted: undefined }} className="cms-account-link">
              <span className="cms-account-avatar">{(displayName || "C").slice(0, 1).toUpperCase()}</span>
              <span className="cms-account-name">{displayName || "My dashboard"}</span>
            </Link>
          ) : (
            <Button asChild variant="outline" size="sm"><Link to="/cms/auth">Sign in</Link></Button>
          )}
          <Button asChild size="sm" className="cms-primary-button">
            <Link to="/cms/new-report" search={{ draft: undefined }}>Report an issue <ArrowUpRight size={15} aria-hidden="true" /></Link>
          </Button>
        </div>
      </header>

      <div className="cms-shell-body">
        <aside className="cms-sidebar" aria-label="Civic portal sections">
          <p className="cms-sidebar-label">CITIZEN PORTAL</p>
          <Link to="/cms" activeOptions={{ exact: true }} className="cms-side-link"><Compass size={17} aria-hidden="true" />Overview</Link>
          <Link to="/cms/new-report" search={{ draft: undefined }} className="cms-side-link"><FilePlus2 size={17} aria-hidden="true" />Report an issue</Link>
          <Link to="/cms/track" search={{ code: undefined }} className="cms-side-link"><ClipboardList size={17} aria-hidden="true" />Track reports</Link>
          <Link to="/cms/dashboard" search={{ submitted: undefined }} className="cms-side-link"><Landmark size={17} aria-hidden="true" />My dashboard</Link>
          <div className="cms-sidebar-bottom">
            <span className="cms-status-dot" />
            <span>Status lookup only<br /><small>Names and evidence stay private</small></span>
          </div>
        </aside>

        <main className="cms-main"><Outlet /></main>
      </div>
    </div>
  );
}