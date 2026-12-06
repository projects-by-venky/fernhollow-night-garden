import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { createFileRoute, Link, useNavigate, useSearch } from "@tanstack/react-router";
import { ArrowRight, ArrowUpRight, FileImage, FilePlus2, FileText, LoaderCircle, LockKeyhole, MapPin, ShieldCheck, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useCmsAuth } from "@/lib/cms-auth";
import { supabase } from "@/integrations/supabase/client";
import { cmsCategories, cmsEvidenceMimeTypes, cmsReportSchema, isAllowedCmsEvidence } from "@/lib/cms-report-validation";
import type { Tables } from "@/integrations/supabase/types";

export const Route = createFileRoute("/cms/new-report")({
  validateSearch: (search: Record<string, unknown>) => ({ draft: typeof search["draft"] === "string" ? search["draft"] : undefined }),
  head: () => ({
    meta: [
      { title: "Report a civic issue — CMS" },
      { name: "description", content: "Submit a civic issue with its location and private supporting evidence." },
      { property: "og:title", content: "Report a civic issue — CMS" },
      { property: "og:description", content: "Submit a civic issue and follow the updates privately." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: NewReportPage,
});

type ReportForm = {
  title: string;
  category: string;
  description: string;
  state: string;
  district: string;
  city: string;
  locality: string;
  latitude: string;
  longitude: string;
};

type ExistingEvidence = Tables<"evidence_files">;
const emptyForm: ReportForm = { title: "", category: "", description: "", state: "", district: "", city: "", locality: "", latitude: "", longitude: "" };

function NewReportPage() {
  const { draft: requestedDraftId } = useSearch({ from: "/cms/new-report" });
  const { user, loading } = useCmsAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState(emptyForm);
  const [files, setFiles] = useState<File[]>([]);
  const [existingEvidence, setExistingEvidence] = useState<ExistingEvidence[]>([]);
  const [draftId, setDraftId] = useState<string | null>(requestedDraftId ?? null);
  const [draftCode, setDraftCode] = useState("");
  const [draftLoading, setDraftLoading] = useState(Boolean(requestedDraftId));
  const [draftError, setDraftError] = useState("");
  const [busy, setBusy] = useState(false);
  const [locating, setLocating] = useState(false);
  const [savingDraft, setSavingDraft] = useState(false);
  const [error, setError] = useState("");
  const [savedMessage, setSavedMessage] = useState("");

  useEffect(() => {
    setDraftId(requestedDraftId ?? null);
    if (!user || !requestedDraftId) {
      if (!requestedDraftId) {
        setForm(emptyForm);
        setFiles([]);
        setExistingEvidence([]);
        setDraftCode("");
        setDraftError("");
      }
      setDraftLoading(false);
      return;
    }
    let active = true;
    setDraftLoading(true);
    setDraftError("");
    void Promise.all([
      supabase.from("reports").select("*").eq("id", requestedDraftId).eq("owner_id", user.id).eq("status", "draft").maybeSingle(),
      supabase.from("evidence_files").select("*").eq("report_id", requestedDraftId).eq("owner_id", user.id),
    ]).then(([reportResult, evidenceResult]) => {
      if (!active) return;
      if (!reportResult.data) {
        setDraftError("This draft isn’t available in your account.");
        setDraftLoading(false);
        return;
      }
      const report = reportResult.data;
      setDraftCode(report.report_code);
      setForm({
        title: report.title,
        category: report.category,
        description: report.description,
        state: report.state,
        district: report.district ?? "",
        city: report.city ?? "",
        locality: report.locality ?? "",
        latitude: report.latitude?.toString() ?? "",
        longitude: report.longitude?.toString() ?? "",
      });
      setExistingEvidence(evidenceResult.data ?? []);
      setDraftLoading(false);
    });
    return () => { active = false; };
  }, [requestedDraftId, user]);

  const update = (field: keyof ReportForm, value: string) => setForm((current) => ({ ...current, [field]: value }));
  const onChooseFiles = (event: ChangeEvent<HTMLInputElement>) => {
    setError("");
    const incoming = Array.from(event.target.files ?? []);
    const next = [...files, ...incoming];
    if (next.length + existingEvidence.length > 8) { setError("Add up to 8 files per report."); event.target.value = ""; return; }
    const invalidFile = incoming.find((file) => !isAllowedCmsEvidence(file));
    if (invalidFile) { setError("Use JPG, PNG, WebP, MP4, MOV, or PDF files up to 50 MB each."); event.target.value = ""; return; }
    setFiles(next);
    event.target.value = "";
  };

  const useCurrentLocation = () => {
    setError("");
    if (!navigator.geolocation) { setError("Location is not available in this browser. Enter coordinates manually instead."); return; }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => { update("latitude", coords.latitude.toFixed(6)); update("longitude", coords.longitude.toFixed(6)); setLocating(false); },
      () => { setError("We couldn’t access your location. You can enter the coordinates manually."); setLocating(false); },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  const save = async (submitReport: boolean) => {
    if (!user || busy) return;
    setError("");
    setSavedMessage("");
    const parsed = cmsReportSchema.safeParse({ ...form, district: form.district, city: form.city, locality: form.locality });
    if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? "Please check the report details."); return; }
    if (!form.category) { setError("Choose a category for this report."); return; }
    const latitude = form.latitude.trim() ? Number(form.latitude) : null;
    const longitude = form.longitude.trim() ? Number(form.longitude) : null;
    if ((latitude === null) !== (longitude === null) || (latitude !== null && (!Number.isFinite(latitude) || latitude < -90 || latitude > 90)) || (longitude !== null && (!Number.isFinite(longitude) || longitude < -180 || longitude > 180))) {
      setError("Enter a valid latitude and longitude together, or leave both empty."); return;
    }
    setBusy(true);
    setSavingDraft(!submitReport);
    const uploadedPaths: string[] = [];
    try {
      const reportValues = {
        owner_id: user.id,
        title: parsed.data.title,
        category: parsed.data.category,
        description: parsed.data.description,
        state: parsed.data.state,
        district: parsed.data.district || null,
        city: parsed.data.city || null,
        locality: parsed.data.locality || null,
        latitude,
        longitude,
      };
      const reportResult = draftId
        ? await supabase.from("reports").update(reportValues).eq("id", draftId).eq("owner_id", user.id).eq("status", "draft").select("id, report_code").single()
        : await supabase.from("reports").insert({ ...reportValues, status: "draft" }).select("id, report_code").single();
      const { data: report, error: createError } = reportResult;
      if (createError) throw createError;
      setDraftId(report.id);
      setDraftCode(report.report_code);

      for (const file of files) {
        const safeName = file.name.replace(/[^\p{L}\p{N}._-]+/gu, "-").slice(-180) || "evidence";
        const path = `${user.id}/${report.id}/${crypto.randomUUID()}-${safeName}`;
        const { error: uploadError } = await supabase.storage.from("cms-evidence").upload(path, file, { contentType: file.type, upsert: false });
        if (uploadError) throw uploadError;
        uploadedPaths.push(path);
        const { error: metadataError } = await supabase.from("evidence_files").insert({
          report_id: report.id, owner_id: user.id, storage_path: path, file_name: safeName, mime_type: file.type, size_bytes: file.size,
        });
        if (metadataError) throw metadataError;
      }

      if (submitReport) {
        const { error: submitError } = await supabase.from("reports").update({ status: "submitted" }).eq("id", report.id).eq("status", "draft");
        if (submitError) throw submitError;
        await navigate({ to: "/cms/dashboard", search: { submitted: report.report_code } });
      } else {
        setFiles([]);
        const { data: evidenceRows } = await supabase.from("evidence_files").select("*").eq("report_id", report.id).eq("owner_id", user.id);
        setExistingEvidence(evidenceRows ?? []);
        setSavedMessage(`Draft saved. Your report code is ${report.report_code}.`);
        if (requestedDraftId !== report.id) await navigate({ to: "/cms/new-report", search: { draft: report.id }, replace: true });
      }
    } catch (caught) {
      if (uploadedPaths.length) {
        await supabase.from("evidence_files").delete().in("storage_path", uploadedPaths);
        await supabase.storage.from("cms-evidence").remove(uploadedPaths);
      }
      setError(caught instanceof Error ? caught.message : "We couldn’t save your report. Please try again.");
    } finally {
      setBusy(false);
      setSavingDraft(false);
    }
  };

  const removeExistingEvidence = async (evidence: ExistingEvidence) => {
    setError("");
    const { error: storageError } = await supabase.storage.from("cms-evidence").remove([evidence.storage_path]);
    if (storageError) { setError("We couldn’t remove that file. Please try again."); return; }
    const { error: rowError } = await supabase.from("evidence_files").delete().eq("id", evidence.id).eq("owner_id", user?.id ?? "");
    if (rowError) { setError("The file was removed, but its list entry could not be updated. Refresh the page to sync it."); return; }
    setExistingEvidence((current) => current.filter((item) => item.id !== evidence.id));
  };

  if (loading) return <div className="cms-state-panel"><LoaderCircle className="cms-spin" size={23} />Checking your account…</div>;
  if (!user) return <div className="cms-state-panel"><LockKeyhole size={27} /><h1>Sign in to submit a report</h1><p>Your account keeps drafts and evidence private while you follow updates.</p><Button asChild className="cms-primary-button"><Link to="/cms/auth">Create an account or sign in <ArrowRight size={16} /></Link></Button></div>;
  if (draftLoading) return <div className="cms-state-panel"><LoaderCircle className="cms-spin" size={23} />Opening your draft…</div>;
  if (draftError) return <div className="cms-state-panel"><LockKeyhole size={27} /><h1>Draft unavailable</h1><p>{draftError}</p><Button asChild variant="outline"><Link to="/cms/dashboard" search={{ submitted: undefined }}>Return to my reports</Link></Button></div>;

  return (
    <div className="cms-content-page cms-report-page">
      <div className="cms-page-heading"><div><p className="cms-eyebrow">CITIZEN REPORTING</p><h1>{draftId ? "Continue your draft." : "Report an issue."}</h1><p>{draftId ? `Draft ${draftCode} · Edit your details and submit when you’re ready.` : "Share the details you know. Your report starts private and stays linked to your account."}</p></div><div className="cms-page-heading-mark"><FilePlus2 size={24} /></div></div>
      <form onSubmit={(event) => { event.preventDefault(); void save(true); }} className="cms-report-form">
        <section className="cms-form-section"><div className="cms-form-section-heading"><span>01</span><div><h2>Issue details</h2><p>Describe the public issue clearly. Avoid sharing anyone’s private contact information.</p></div></div>
          <div className="cms-field"><Label htmlFor="report-title">Report title <span>Required</span></Label><Input id="report-title" value={form.title} required minLength={5} maxLength={160} onChange={(event) => update("title", event.target.value)} placeholder="e.g. Deep pothole on the main road" /></div>
          <div className="cms-field"><Label htmlFor="report-category">Category <span>Required</span></Label><select id="report-category" required value={form.category} onChange={(event) => update("category", event.target.value)}><option value="">Choose an issue category</option>{cmsCategories.map((category) => <option key={category} value={category}>{category}</option>)}</select></div>
          <div className="cms-field"><div className="cms-field-label"><Label htmlFor="report-description">What happened? <span>Required</span></Label><span>{form.description.length}/5000</span></div><Textarea id="report-description" rows={5} required minLength={20} maxLength={5000} value={form.description} onChange={(event) => update("description", event.target.value)} placeholder="Share what you observed, when you noticed it, and how it affects the area." /></div>
        </section>

        <section className="cms-form-section"><div className="cms-form-section-heading"><span>02</span><div><h2>Where is it?</h2><p>Add the location as specifically as you can. Coordinates are optional.</p></div></div>
          <div className="cms-form-grid"><div className="cms-field"><Label htmlFor="report-state">State / union territory <span>Required</span></Label><Input id="report-state" autoComplete="address-level1" required maxLength={100} value={form.state} onChange={(event) => update("state", event.target.value)} placeholder="State or union territory" /></div><div className="cms-field"><Label htmlFor="report-district">District</Label><Input id="report-district" autoComplete="address-level2" maxLength={100} value={form.district} onChange={(event) => update("district", event.target.value)} placeholder="District" /></div><div className="cms-field"><Label htmlFor="report-city">City / town</Label><Input id="report-city" autoComplete="address-level2" maxLength={100} value={form.city} onChange={(event) => update("city", event.target.value)} placeholder="City or town" /></div><div className="cms-field"><Label htmlFor="report-locality">Locality / landmark</Label><Input id="report-locality" maxLength={160} value={form.locality} onChange={(event) => update("locality", event.target.value)} placeholder="Street, area, or nearby landmark" /></div></div>
          <div className="cms-location-row"><MapPin size={18} /><div><strong>Optional map coordinates</strong><span>Only include coordinates if you are comfortable sharing this precise location.</span></div><Button type="button" variant="outline" size="sm" disabled={locating} onClick={useCurrentLocation}>{locating ? <LoaderCircle className="cms-spin" /> : <MapPin />} Use my location</Button></div>
          <div className="cms-form-grid cms-coordinate-grid"><div className="cms-field"><Label htmlFor="report-lat">Latitude</Label><Input id="report-lat" type="number" min={-90} max={90} step="any" value={form.latitude} onChange={(event) => update("latitude", event.target.value)} placeholder="e.g. 18.5204" /></div><div className="cms-field"><Label htmlFor="report-lng">Longitude</Label><Input id="report-lng" type="number" min={-180} max={180} step="any" value={form.longitude} onChange={(event) => update("longitude", event.target.value)} placeholder="e.g. 73.8567" /></div></div>
        </section>

        <section className="cms-form-section"><div className="cms-form-section-heading"><span>03</span><div><h2>Supporting evidence</h2><p>Files are stored privately and only you can view them. Optional, up to 8 files.</p></div></div>
          <label className="cms-upload-zone" htmlFor="report-evidence"><span className="cms-upload-icon"><FileImage size={19} /></span><strong>Add photos, videos, or documents</strong><span>JPG, PNG, WebP, MP4, MOV, or PDF · Up to 50 MB each</span><span className="cms-upload-button">Choose files</span><input id="report-evidence" type="file" accept={cmsEvidenceMimeTypes.join(",")} multiple onChange={onChooseFiles} /></label>
          {existingEvidence.length > 0 && <div className="cms-existing-files"><p>Already attached</p><ul>{existingEvidence.map((item) => <li key={item.id}><FileText size={15} /><span>{item.file_name}<small>{(item.size_bytes / 1024 / 1024).toFixed(2)} MB · private</small></span><Button type="button" variant="ghost" size="icon" aria-label={`Remove ${item.file_name}`} onClick={() => void removeExistingEvidence(item)}><Trash2 size={15} /></Button></li>)}</ul></div>}
          {files.length > 0 && <ul className="cms-file-list">{files.map((file, index) => <li key={`${file.name}-${index}`}><FileText size={16} /><span>{file.name}<small>{(file.size / 1024 / 1024).toFixed(2)} MB</small></span><Button type="button" variant="ghost" size="icon" aria-label={`Remove ${file.name}`} onClick={() => setFiles((current) => current.filter((_, fileIndex) => fileIndex !== index))}><Trash2 size={16} /></Button></li>)}</ul>}
          <div className="cms-evidence-note"><ShieldCheck size={16} /><p>Submitted information is not independently verified by this form. Keep original files for your records.</p></div>
        </section>

        {error && <p className="cms-form-message cms-form-error" role="alert">{error}</p>}
        {savedMessage && <p className="cms-form-message cms-form-success" role="status">{savedMessage}</p>}
        <div className="cms-report-actions"><Button type="button" variant="outline" disabled={busy} onClick={() => { const formElement = document.querySelector<HTMLFormElement>(".cms-report-form"); if (!formElement?.reportValidity()) return; void save(false); }} className="cms-secondary-button">{savingDraft ? <LoaderCircle className="cms-spin" /> : null}{savingDraft ? "Saving draft…" : "Save as draft"}</Button><Button type="submit" disabled={busy} className="cms-primary-button">{busy && !savingDraft ? <LoaderCircle className="cms-spin" /> : null}Submit report <ArrowRight size={16} /></Button></div>
      <p className="cms-report-footnote"><LockKeyhole size={13} />Your name and evidence stay private to your account. <Link to="/cms/track" search={{ code: undefined }}>Already have a report code? Track it <ArrowUpRight size={13} /></Link></p>
      </form>
    </div>
  );
}