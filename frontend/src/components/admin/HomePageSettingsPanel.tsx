"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  Loader2,
  Plus,
  RefreshCw,
  Save,
  Star,
  Trash2,
  Upload,
} from "lucide-react";
import {
  FooterCmsData,
  FounderCmsData,
  HeroCmsData,
  MembershipCmsData,
  NavbarCmsData,
  TestimonialsCmsData,
  ReelsGridCmsData,
  ServicesCmsData,
} from "@/types/homeCms";
import { useToast } from "@/components/ui/ToastContext";
import { API_BASE_URL as API_BASE, apiFetch } from "@/lib/api";
import { DEFAULT_NAVBAR } from "@/components/home/Navbar";


type StepTab = "navbar" | "hero" | "services" | "membership" | "reels" | "founder" | "testimonials" | "footer";

interface AdminTestimonial {
  id: string;
  source: "GOOGLE_GBP" | "MANUAL";
  author_name: string;
  author_subtitle?: string | null;
  rating: number;
  amenity_tag: string;
  quote: string;
  is_featured: boolean;
  is_visible: boolean;
  sort_order: number;
}

interface AdminTestimonialSettings {
  testimonials_source_mode: "GOOGLE_ONLY" | "MANUAL_ONLY" | "BOTH_HYBRID";
  gbp_account_id: string;
  gbp_location_id: string;
  gbp_place_review_url: string;
  gbp_cached_rating: number;
  gbp_cached_total_reviews: number;
  gbp_min_star_filter: number;
  gbp_last_synced_at?: string | null;
}

interface ClubSubscriber {
  id: string;
  contact: string;
  contact_type: string;
  created_at: string;
}

const DEFAULT_TESTIMONIALS: TestimonialsCmsData = {
  headingLine1: "Voices of Our",
  headingLine2: "Community",
  marqueeWords: ["TURF", "POOL", "CO-WORKING", "BANQUET", "CAFE"],
  photos: {
    turf: "/images/TURF.webp",
    pool: "/images/swiiming pool.webp",
    "co-working": "/images/co working space.webp",
    banquet: "/images/Banqurt hall.webp",
    cafe: "/images/cafe.webp",
  },
};

function Field({
  label,
  value,
  onChange,
  rows,
  wide,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  rows?: number;
  wide?: boolean;
  placeholder?: string;
}) {
  const cls = "w-full rounded-xl border border-white/15 bg-[#0f1e26] px-3 py-2 text-white";
  return (
    <label className={`space-y-1 text-xs ${wide ? "@lg:col-span-2" : ""}`}>
      <span className="text-[#B5C7BF]">{label}</span>
      {rows ? (
        <textarea rows={rows} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} className={cls} />
      ) : (
        <input value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} className={cls} />
      )}
    </label>
  );
}

function MediaUploadField({
  label,
  accept,
  value,
  allowLink = true,
  linkPlaceholder = "Or paste media / reel URL...",
  onUploaded,
  onError,
}: {
  label: string;
  accept: "video/*" | "image/*";
  value: string;
  allowLink?: boolean;
  linkPlaceholder?: string;
  onUploaded: (url: string) => void;
  onError: (msg: string) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const { showToast } = useToast();

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);

    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const res = await apiFetch(`${API_BASE}/api/admin/upload`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            filename: file.name,
            dataBase64: reader.result,
          }),
        });
        const data = await res.json();
        if (!res.ok || !data.url) {
          onError(data.error || "Upload failed.");
        } else {
          onUploaded(data.url);
          showToast(`${label} uploaded`, "success", data.url);
        }
      } catch {
        onError("Upload failed. Check backend connection.");
      } finally {
        setUploading(false);
        if (inputRef.current) inputRef.current.value = "";
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-1.5 text-xs">
      <span className="text-[#B5C7BF] block">{label}</span>
      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-white/15 bg-[#0f1e26] px-3 py-2">
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          onChange={handleFile}
          className="hidden"
        />
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#F5C724] hover:bg-[#ffd644] px-3 py-1.5 text-[11px] font-bold text-[#081116] shrink-0 cursor-pointer disabled:opacity-50"
        >
          {uploading ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Upload className="h-3.5 w-3.5" />
          )}
          <span>{uploading ? "Uploading..." : accept === "video/*" ? "Upload Video" : "Upload Image"}</span>
        </button>
        {allowLink ? (
          <input
            type="text"
            value={value}
            onChange={(e) => onUploaded(e.target.value)}
            placeholder={linkPlaceholder}
            className="flex-1 min-w-[140px] bg-[#081116] rounded-lg px-2.5 py-1.5 text-[11px] text-white placeholder:text-white/30 focus:outline-none focus:ring-1 focus:ring-[#F5C724]/50"
          />
        ) : (
          <span className="text-[11px] text-[#B5C7BF] truncate">
            {value || "No file uploaded"}
          </span>
        )}
      </div>
    </div>
  );
}

const STEPS: { id: StepTab; label: string }[] = [
  { id: "navbar", label: "Menu bar" },
  { id: "hero", label: "Top banner" },
  { id: "services", label: "Services" },
  { id: "membership", label: "Membership" },
  { id: "reels", label: "Reels" },
  { id: "founder", label: "Founder & About us" },
  { id: "testimonials", label: "Reviews" },
  { id: "footer", label: "Footer & subscribers" },
];

/** Where each editable part lives on the public home page (page order matters for scroll sync). */
const SECTION_SELECTORS: Record<StepTab, string> = {
  navbar: "header",
  hero: "section",
  services: "#services",
  membership: "#membership",
  reels: "#reels",
  founder: "#founder",
  testimonials: "#testimonials",
  footer: "footer",
};
const PAGE_ORDER: StepTab[] = ["navbar", "hero", "services", "reels", "membership", "founder", "testimonials", "footer"];

export default function HomePageSettingsPanel() {
  const { showToast } = useToast();
  const [step, setStep] = useState<StepTab>("hero");
  const frameRef = useRef<HTMLIFrameElement>(null);
  const restoreY = useRef<number | null>(null);
  const autoScrolling = useRef(false);

  const sectionEl = (doc: Document, id: StepTab) => doc.querySelector(SECTION_SELECTORS[id]);

  /** Preview -> editor: follow the page as the admin scrolls it, or clicks a part of it. */
  const onPreviewLoad = () => {
    const win = frameRef.current?.contentWindow;
    const doc = win?.document;
    if (!win || !doc) return;
    if (restoreY.current !== null) {
      win.scrollTo(0, restoreY.current);
      restoreY.current = null;
    }
    win.addEventListener(
      "scroll",
      () => {
        if (autoScrolling.current) return;
        const line = win.innerHeight * 0.4;
        let current: StepTab = "hero";
        for (const id of PAGE_ORDER) {
          const el = sectionEl(doc, id);
          if (el && el.getBoundingClientRect().top <= line) current = id;
        }
        setStep(current);
      },
      { passive: true },
    );
    doc.addEventListener(
      "click",
      (e) => {
        e.preventDefault(); // keep the preview on this page; the click just picks what to edit
        const hit = PAGE_ORDER.find((id) => sectionEl(doc, id)?.contains(e.target as Node));
        if (hit) setStep(hit);
      },
      true,
    );
  };

  /** Editor -> preview: scroll the page to the part being edited. */
  const goToStep = (id: StepTab) => {
    setStep(id);
    const el = frameRef.current?.contentDocument && sectionEl(frameRef.current.contentDocument, id);
    if (!el) return;
    autoScrolling.current = true;
    el.scrollIntoView({ behavior: "smooth", block: "start" });
    setTimeout(() => (autoScrolling.current = false), 900);
  };

  /** Reload the preview after a save so it shows the live content, keeping the scroll place. */
  const refreshPreview = () => {
    const win = frameRef.current?.contentWindow;
    if (!win) return;
    restoreY.current = win.scrollY;
    win.location.reload();
  };
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [navbar, setNavbar] = useState<NavbarCmsData>(DEFAULT_NAVBAR);
  const [testiCms, setTestiCms] = useState<TestimonialsCmsData>(DEFAULT_TESTIMONIALS);
  const [hero, setHero] = useState<HeroCmsData | null>(null);
  const [services, setServices] = useState<ServicesCmsData | null>(null);
  const [membership, setMembership] = useState<MembershipCmsData | null>(null);
  const [reels, setReels] = useState<ReelsGridCmsData | null>(null);
  const [founder, setFounder] = useState<FounderCmsData | null>(null);
  const [footer, setFooter] = useState<FooterCmsData | null>(null);

  const [tSettings, setTSettings] = useState<AdminTestimonialSettings>({
    testimonials_source_mode: "BOTH_HYBRID",
    gbp_account_id: "",
    gbp_location_id: "",
    gbp_place_review_url: "https://g.page/r/",
    gbp_cached_rating: 4.9,
    gbp_cached_total_reviews: 142,
    gbp_min_star_filter: 4,
  });
  const [reviews, setReviews] = useState<AdminTestimonial[]>([]);
  const [syncingGbp, setSyncingGbp] = useState(false);

  const [newRevName, setNewRevName] = useState("");
  const [newRevSub, setNewRevSub] = useState("");
  const [newRevTag, setNewRevTag] = useState("Turf");
  const [newRevRating, setNewRevRating] = useState(5);
  const [newRevQuote, setNewRevQuote] = useState("");

  const [subscribers, setSubscribers] = useState<ClubSubscriber[]>([]);

  const showNotice = (msg: string) => {
    setNotice(msg);
    showToast(msg, "success");
    refreshPreview();
    setTimeout(() => setNotice(null), 3500);
  };

  const reportError = (msg: string) => {
    setErrorMsg(msg);
    showToast(msg, "error");
  };

  const loadAll = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const [cmsRes, tRes, subRes] = await Promise.all([
        apiFetch(`${API_BASE}/api/cms/global`),
        apiFetch(`${API_BASE}/api/admin/testimonials`),
        apiFetch(`${API_BASE}/api/admin/subscribers`),
      ]);

      if (cmsRes.ok) {
        const cmsData = await cmsRes.json();
        const s = cmsData?.sections || {};
        if (s.navbar) setNavbar({ ...DEFAULT_NAVBAR, ...s.navbar });
        if (s.testimonials_section)
          setTestiCms({
            ...DEFAULT_TESTIMONIALS,
            ...s.testimonials_section,
            photos: { ...DEFAULT_TESTIMONIALS.photos, ...(s.testimonials_section.photos ?? {}) },
          });
        if (s.hero) setHero(s.hero);
        if (s.services) setServices(s.services);
        if (s.membership_section) setMembership(s.membership_section);
        if (s.reels_grid) setReels(s.reels_grid);
        if (s.founder_section) setFounder(s.founder_section);
        if (s.footer) setFooter(s.footer);
      }

      if (tRes.ok) {
        const tData = await tRes.json();
        if (tData?.settings) {
          setTSettings({
            testimonials_source_mode: tData.settings.testimonials_source_mode || "BOTH_HYBRID",
            gbp_account_id: tData.settings.gbp_account_id || "",
            gbp_location_id: tData.settings.gbp_location_id || "",
            gbp_place_review_url: tData.settings.gbp_place_review_url || "",
            gbp_cached_rating: Number(tData.settings.gbp_cached_rating ?? 4.9),
            gbp_cached_total_reviews: Number(tData.settings.gbp_cached_total_reviews ?? 0),
            gbp_min_star_filter: Number(tData.settings.gbp_min_star_filter ?? 4),
            gbp_last_synced_at: tData.settings.gbp_last_synced_at || null,
          });
        }
        setReviews(Array.isArray(tData?.reviews) ? tData.reviews : []);
      }

      if (subRes.ok) {
        const subData = await subRes.json();
        setSubscribers(Array.isArray(subData?.subscribers) ? subData.subscribers : []);
      }
    } catch {
      setErrorMsg("Unable to reach Express backend on port 4000.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const saveCmsSection = async (sectionKey: string, payload: unknown, label: string) => {
    setSaving(true);
    setErrorMsg(null);
    try {
      const res = await apiFetch(`${API_BASE}/api/cms/global/${sectionKey}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content_json: payload, is_visible: true }),
      });
      if (!res.ok) {
        reportError(`Failed to save ${label}.`);
      } else {
        showNotice(`${label} saved. It's live on the website.`);
      }
    } catch {
      reportError("Network error while saving.");
    } finally {
      setSaving(false);
    }
  };

  const saveTestimonialSettings = async () => {
    setSaving(true);
    setErrorMsg(null);
    try {
      const res = await apiFetch(`${API_BASE}/api/admin/testimonials/settings`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(tSettings),
      });
      if (!res.ok) reportError("Failed to save testimonial settings.");
      else showNotice("Testimonial source mode & GBP settings saved.");
    } catch {
      reportError("Network error.");
    } finally {
      setSaving(false);
    }
  };

  const syncGoogleReviews = async () => {
    setSyncingGbp(true);
    setErrorMsg(null);
    try {
      const res = await apiFetch(`${API_BASE}/api/admin/testimonials/sync-google`, {
        method: "POST",
      });
      const data = await res.json();
      showNotice(data.message || "Google sync completed.");
      await loadAll();
    } catch {
      reportError("Google sync request failed.");
    } finally {
      setSyncingGbp(false);
    }
  };

  const addManualReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRevName.trim() || !newRevQuote.trim()) return;
    try {
      const res = await apiFetch(`${API_BASE}/api/admin/testimonials`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          author_name: newRevName.trim(),
          author_subtitle: newRevSub.trim(),
          rating: newRevRating,
          amenity_tag: newRevTag,
          quote: newRevQuote.trim(),
          is_featured: true,
          is_visible: true,
        }),
      });
      if (res.ok) {
        setNewRevName("");
        setNewRevSub("");
        setNewRevQuote("");
        showNotice("Manual review added.");
        await loadAll();
      }
    } catch {
      setErrorMsg("Failed to add review.");
    }
  };

  const patchReview = async (id: string, patch: Partial<AdminTestimonial>) => {
    try {
      await apiFetch(`${API_BASE}/api/admin/testimonials/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      showNotice("Review updated.");
      await loadAll();
    } catch {
      reportError("Failed to update review.");
    }
  };

  const deleteReview = async (id: string) => {
    try {
      await apiFetch(`${API_BASE}/api/admin/testimonials/${id}`, { method: "DELETE" });
      showNotice("Review deleted.");
      await loadAll();
    } catch {
      reportError("Failed to delete review.");
    }
  };

  const exportSubscribersCsv = () => {
    const csv = ["contact,type,created_at"]
      .concat(subscribers.map((s) => `${s.contact},${s.contact_type},${s.created_at}`))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "porunai-club-subscribers.csv";
    a.click();
    URL.revokeObjectURL(url);
    showNotice("Subscribers CSV exported.");
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-2xl text-sm text-[#B5C7BF]">
          Scroll the page on the left, or click anything on it, and its content opens on the right.
          Change text, images and links, then press <b className="text-[#F4F6F5]">Save changes</b>: the page updates straight away.
        </p>
        <div className="flex gap-2">
          <a
            href="/"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-full border border-white/15 px-4 py-2 text-sm font-medium text-[#F4F6F5] transition hover:bg-white/10"
          >
            <ExternalLink className="h-4 w-4" />
            <span>Open site</span>
          </a>
          <button
            type="button"
            onClick={() => {
              void loadAll();
              refreshPreview();
            }}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-full border border-white/15 px-4 py-2 text-sm font-medium text-[#F4F6F5] transition hover:bg-white/10 cursor-pointer"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_460px]">
        <div className="h-[55vh] overflow-hidden rounded-3xl border border-white/15 bg-black lg:sticky lg:top-20 lg:h-[calc(100vh-11rem)]">
          <iframe
            ref={frameRef}
            src="/preview-home"
            title="Home page preview"
            onLoad={onPreviewLoad}
            className="h-full w-full border-0 bg-white"
          />
        </div>

        <div className="@container min-w-0 space-y-4 lg:h-[calc(100vh-11rem)] lg:overflow-y-auto lg:pr-1">
          <div className="sticky top-0 z-10 -mx-1 flex gap-1.5 overflow-x-auto bg-[#081116] px-1 py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {STEPS.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => goToStep(s.id)}
                aria-current={step === s.id ? "page" : undefined}
                className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-medium transition cursor-pointer ${
                  step === s.id
                    ? "bg-[#F5C724] text-[#081116]"
                    : "bg-white/[0.06] text-[#DCE6E1] hover:bg-white/[0.12]"
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>

      {notice && (
        <div className="rounded-2xl border border-emerald-400/40 bg-emerald-500/15 px-4 py-3 text-xs font-semibold text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4" />
          <span>{notice}</span>
        </div>
      )}
      {errorMsg && (
        <div className="rounded-2xl border border-rose-400/35 bg-rose-500/10 px-4 py-3 text-xs font-medium text-rose-200">
          {errorMsg}
        </div>
      )}

      {loading ? (
        <div className="py-12 flex justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-[#F5C724]" />
        </div>
      ) : (
        <>
          {step === "navbar" && (
            <div className="rounded-3xl border border-white/15 bg-[#081116]/85 p-6 space-y-5">
              <h3 className="text-lg font-semibold text-[#F4F6F5]">Menu bar and Facilities list</h3>
              <MediaUploadField
                label="Logo"
                accept="image/*"
                value={navbar.logoUrl}
                onUploaded={(url) => setNavbar({ ...navbar, logoUrl: url })}
                onError={setErrorMsg}
              />
              <div className="grid grid-cols-1 @sm:grid-cols-2 gap-2">
                <Field label="Login button text" value={navbar.loginLabel} onChange={(v) => setNavbar({ ...navbar, loginLabel: v })} />
                <Field label="Book Now button text" value={navbar.bookNowLabel} onChange={(v) => setNavbar({ ...navbar, bookNowLabel: v })} />
              </div>
              <Field
                label="Facilities menu name"
                value={navbar.facilitiesLabel}
                onChange={(v) => setNavbar({ ...navbar, facilitiesLabel: v })}
              />
              <div className="text-xs font-bold text-white">Facilities list</div>
              {navbar.facilities.map((f, i) => {
                const set = (patch: Partial<typeof f>) =>
                  setNavbar({ ...navbar, facilities: navbar.facilities.map((x, j) => (j === i ? { ...x, ...patch } : x)) });
                return (
                  <div key={i} className="space-y-2 rounded-2xl border border-white/10 bg-[#0f1e26] p-3">
                    <div className="grid grid-cols-1 @sm:grid-cols-2 gap-2">
                      <Field label="Name" value={f.label} onChange={(v) => set({ label: v })} />
                      <Field label="Goes to" value={f.href} onChange={(v) => set({ href: v })} />
                    </div>
                    <div className="flex items-end gap-2">
                      <div className="flex-1">
                        <Field label="Short description" value={f.desc} onChange={(v) => set({ desc: v })} />
                      </div>
                      <button
                        type="button"
                        onClick={() => setNavbar({ ...navbar, facilities: navbar.facilities.filter((_, j) => j !== i) })}
                        className="rounded-lg border border-rose-400/30 p-2.5 text-rose-300 cursor-pointer"
                        aria-label="Remove"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
              <button
                type="button"
                onClick={() =>
                  setNavbar({ ...navbar, facilities: [...navbar.facilities, { label: "New facility", desc: "", href: "/" }] })
                }
                className="inline-flex items-center gap-1 rounded-full border border-[#F5C724]/40 px-3 py-1 text-[11px] font-bold text-[#F5C724] cursor-pointer"
              >
                <Plus className="h-3 w-3" /> Add facility
              </button>

              <div className="text-xs font-bold text-white">Other menu links</div>
              {navbar.links.map((l, i) => {
                const set = (patch: Partial<typeof l>) =>
                  setNavbar({ ...navbar, links: navbar.links.map((x, j) => (j === i ? { ...x, ...patch } : x)) });
                return (
                  <div key={i} className="grid grid-cols-1 @sm:grid-cols-2 gap-2">
                    <Field label={`Link ${i + 1} text`} value={l.label} onChange={(v) => set({ label: v })} />
                    <Field label={`Link ${i + 1} goes to`} value={l.href} onChange={(v) => set({ href: v })} />
                  </div>
                );
              })}

              <button
                type="button"
                disabled={saving}
                onClick={() => void saveCmsSection("navbar", navbar, "Menu bar")}
                className="inline-flex items-center gap-2 rounded-full bg-[#F5C724] hover:bg-[#ffd644] px-5 py-2.5 text-xs font-bold text-[#081116] cursor-pointer"
              >
                <Save className="h-4 w-4" />
                <span>Save changes</span>
              </button>
            </div>
          )}

          {/* STEP 1: HERO SETTINGS */}
          {step === "hero" && hero && (
            <div className="rounded-3xl border border-white/15 bg-[#081116]/85 p-6 space-y-5">
              <h3 className="text-lg font-semibold text-[#F4F6F5]">
                Top banner: video, emblem and rotating cards
              </h3>

              <div className="grid grid-cols-1 @lg:grid-cols-3 gap-4">
                <MediaUploadField
                  label="Banner video"
                  accept="video/*"
                  value={hero.videoUrl}
                  onUploaded={(url) => setHero({ ...hero, videoUrl: url })}
                  onError={setErrorMsg}
                />
                <MediaUploadField
                  label="Banner image (shown while video loads)"
                  accept="image/*"
                  value={hero.posterUrl}
                  onUploaded={(url) => setHero({ ...hero, posterUrl: url })}
                  onError={setErrorMsg}
                />
                <MediaUploadField
                  label="Centre emblem"
                  accept="image/*"
                  value={hero.goatImageUrl}
                  onUploaded={(url) => setHero({ ...hero, goatImageUrl: url })}
                  onError={setErrorMsg}
                />
              </div>

              <div className="grid grid-cols-1 @lg:grid-cols-3 gap-4 text-xs">
                <label className="space-y-1">
                  <span className="text-[#B5C7BF]">Headline, line 1 (white)</span>
                  <input
                    value={hero.headlineLine1 || ""}
                    onChange={(e) => setHero({ ...hero, headlineLine1: e.target.value })}
                    className="w-full rounded-xl border border-white/15 bg-[#0f1e26] px-3 py-2 text-white"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[#B5C7BF]">Headline, line 2 (gold)</span>
                  <input
                    value={hero.headlineLine2 || ""}
                    onChange={(e) => setHero({ ...hero, headlineLine2: e.target.value })}
                    className="w-full rounded-xl border border-white/15 bg-[#0f1e26] px-3 py-2 text-[#F5C724]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[#B5C7BF]">Headline, line 3 (white)</span>
                  <input
                    value={hero.headlineLine3 || ""}
                    onChange={(e) => setHero({ ...hero, headlineLine3: e.target.value })}
                    className="w-full rounded-xl border border-white/15 bg-[#0f1e26] px-3 py-2 text-white"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[#B5C7BF]">Card rotation speed (seconds per turn)</span>
                  <input
                    type="number"
                    min={6}
                    max={60}
                    value={hero.orbitDurationSec ?? 18}
                    onChange={(e) =>
                      setHero({ ...hero, orbitDurationSec: Number(e.target.value) || 18 })
                    }
                    className="w-full rounded-xl border border-white/15 bg-[#0f1e26] px-3 py-2 text-white"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[#B5C7BF]">Book Now button text</span>
                  <input
                    value={hero.bookNowLabel}
                    onChange={(e) => setHero({ ...hero, bookNowLabel: e.target.value })}
                    className="w-full rounded-xl border border-white/15 bg-[#0f1e26] px-3 py-2 text-white"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[#B5C7BF]">Book Now button goes to (e.g. #services)</span>
                  <input
                    value={hero.bookNowHref}
                    onChange={(e) => setHero({ ...hero, bookNowHref: e.target.value })}
                    className="w-full rounded-xl border border-white/15 bg-[#0f1e26] px-3 py-2 text-[#B5C7BF]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[#B5C7BF]">About us button text</span>
                  <input
                    value={hero.aboutLabel}
                    onChange={(e) => setHero({ ...hero, aboutLabel: e.target.value })}
                    className="w-full rounded-xl border border-white/15 bg-[#0f1e26] px-3 py-2 text-white"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[#B5C7BF]">About us button goes to (e.g. /about)</span>
                  <input
                    value={hero.aboutHref}
                    onChange={(e) => setHero({ ...hero, aboutHref: e.target.value })}
                    className="w-full rounded-xl border border-white/15 bg-[#0f1e26] px-3 py-2 text-[#B5C7BF]"
                  />
                </label>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="text-xs font-bold text-white">
                    Rotating service cards
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setHero({
                        ...hero,
                        cards: [
                          ...(hero.cards || []),
                          {
                            id: `hc-${Date.now()}`,
                            title: "New Service",
                            imageUrl: "/images/TURF.jpg",
                            href: "/turf",
                          },
                        ],
                      })
                    }
                    className="inline-flex items-center gap-1 rounded-full border border-[#F5C724]/40 px-3 py-1 text-[11px] font-bold text-[#F5C724] cursor-pointer"
                  >
                    <Plus className="h-3 w-3" /> Add Card
                  </button>
                </div>

                <div className="grid grid-cols-1 @lg:grid-cols-2 gap-3">
                  {(hero.cards || []).map((card, idx) => (
                    <div
                      key={card.id}
                      className="rounded-2xl border border-white/10 bg-[#0f1e26] p-3 space-y-2.5 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <input
                          value={card.title}
                          onChange={(e) => {
                            const next = [...hero.cards];
                            next[idx] = { ...card, title: e.target.value };
                            setHero({ ...hero, cards: next });
                          }}
                          placeholder="Card title"
                          className="w-full rounded-lg bg-[#081116] px-2.5 py-1.5 font-bold text-[#F5C724]"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setHero({
                              ...hero,
                              cards: hero.cards.filter((_, i) => i !== idx),
                            })
                          }
                          className="rounded-lg border border-rose-400/30 p-1.5 text-rose-300 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <input
                        value={card.href}
                        onChange={(e) => {
                          const next = [...hero.cards];
                          next[idx] = { ...card, href: e.target.value };
                          setHero({ ...hero, cards: next });
                        }}
                        placeholder="Link (e.g. /turf#book-slots)"
                        className="w-full rounded-lg bg-[#081116] px-2.5 py-1.5 text-[#B5C7BF]"
                      />
                      <MediaUploadField
                        label="Card image"
                        accept="image/*"
                        value={card.imageUrl}
                        onUploaded={(url) => {
                          const next = [...hero.cards];
                          next[idx] = { ...card, imageUrl: url };
                          setHero({ ...hero, cards: next });
                        }}
                        onError={setErrorMsg}
                      />
                    </div>
                  ))}
                </div>
              </div>

              <button
                type="button"
                disabled={saving}
                onClick={() => void saveCmsSection("hero", hero, "Hero Settings")}
                className="inline-flex items-center gap-2 rounded-full bg-[#F5C724] hover:bg-[#ffd644] px-5 py-2.5 text-xs font-bold text-[#081116] cursor-pointer"
              >
                <Save className="h-4 w-4" />
                <span>Save changes</span>
              </button>
            </div>
          )}

          {/* STEP 2: SERVICES SECTION */}
          {step === "services" && services && (
            <div className="rounded-3xl border border-white/15 bg-[#081116]/85 p-6 space-y-5">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-[#F4F6F5]">
                  Services section
                </h3>
                <button
                  type="button"
                  onClick={() =>
                    setServices({
                      ...services,
                      items: [
                        ...services.items,
                        {
                          id: `svc-${Date.now()}`,
                          title: "New Club Service",
                          topBadge: "New",
                          bannerText: "6 AM – 10 PM",
                          bannerIcon: "Sparkles",
                          actionLabel: "Book",
                          imageUrl: "/images/TURF.jpg",
                          href: "/turf",
                          spotlightRgb: "245, 199, 36",
                          staggerDirection: "down",
                          isVisible: true,
                          features: [
                            { label: "Pro", icon: "Trophy" },
                            { label: "Lights", icon: "Sun" },
                            { label: "Squad", icon: "Users" },
                            { label: "0% Fee", icon: "ShieldCheck" },
                          ],
                        },
                      ],
                    })
                  }
                  className="inline-flex items-center gap-1 rounded-full border border-[#F5C724]/40 px-3 py-1.5 text-xs font-bold text-[#F5C724] cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Card
                </button>
              </div>

              <div className="grid grid-cols-1 @lg:grid-cols-3 gap-4 text-xs">
                <label className="space-y-1">
                  <span className="text-[#B5C7BF]">Heading</span>
                  <input
                    value={services.heading}
                    onChange={(e) => setServices({ ...services, heading: e.target.value })}
                    className="w-full rounded-xl border border-white/15 bg-[#0f1e26] px-3 py-2 text-white"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[#B5C7BF]">Subheading</span>
                  <input
                    value={services.subheading}
                    onChange={(e) => setServices({ ...services, subheading: e.target.value })}
                    className="w-full rounded-xl border border-white/15 bg-[#0f1e26] px-3 py-2 text-white"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[#B5C7BF]">Delay between cards appearing (ms)</span>
                  <input
                    type="number"
                    value={services.staggerMs}
                    onChange={(e) =>
                      setServices({ ...services, staggerMs: Number(e.target.value) || 85 })
                    }
                    className="w-full rounded-xl border border-white/15 bg-[#0f1e26] px-3 py-2 text-white"
                  />
                </label>
              </div>

              <div className="space-y-3">
                {services.items.map((item, idx) => (
                  <div
                    key={item.id}
                    className="rounded-2xl border border-white/10 bg-[#0f1e26] p-4 space-y-3 text-xs"
                  >
                    <div className="grid grid-cols-1 @lg:grid-cols-6 gap-2.5 items-center">
                      <input
                        value={item.title}
                        onChange={(e) => {
                          const next = [...services.items];
                          next[idx] = { ...item, title: e.target.value };
                          setServices({ ...services, items: next });
                        }}
                        placeholder="Title"
                        className="rounded-lg bg-[#081116] px-2.5 py-2 font-bold text-white"
                      />
                      <input
                        value={item.topBadge || ""}
                        onChange={(e) => {
                          const next = [...services.items];
                          next[idx] = { ...item, topBadge: e.target.value };
                          setServices({ ...services, items: next });
                        }}
                        placeholder="Small badge (e.g. 5s & 7s)"
                        className="rounded-lg bg-[#081116] px-2.5 py-2 text-[#F5C724]"
                      />
                      <input
                        value={item.bannerText || ""}
                        onChange={(e) => {
                          const next = [...services.items];
                          next[idx] = { ...item, bannerText: e.target.value };
                          setServices({ ...services, items: next });
                        }}
                        placeholder="Highlighted banner text"
                        className="rounded-lg bg-[#081116] px-2.5 py-2 text-white"
                      />
                      <input
                        value={item.priceText || ""}
                        onChange={(e) => {
                          const next = [...services.items];
                          next[idx] = { ...item, priceText: e.target.value };
                          setServices({ ...services, items: next });
                        }}
                        placeholder="Price (e.g. From ₹800 / hour), optional"
                        className="rounded-lg bg-[#081116] px-2.5 py-2 text-white"
                      />
                      <input
                        value={item.actionLabel || ""}
                        onChange={(e) => {
                          const next = [...services.items];
                          next[idx] = { ...item, actionLabel: e.target.value };
                          setServices({ ...services, items: next });
                        }}
                        placeholder="Button text (e.g. Book)"
                        className="rounded-lg bg-[#081116] px-2.5 py-2 text-[#F5C724]"
                      />
                      <input
                        value={item.href}
                        onChange={(e) => {
                          const next = [...services.items];
                          next[idx] = { ...item, href: e.target.value };
                          setServices({ ...services, items: next });
                        }}
                        placeholder="Link"
                        className="rounded-lg bg-[#081116] px-2.5 py-2 text-[#B5C7BF]"
                      />
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            const next = [...services.items];
                            next[idx] = { ...item, isVisible: !item.isVisible };
                            setServices({ ...services, items: next });
                          }}
                          className="rounded-lg border border-white/15 px-2.5 py-1.5 text-white cursor-pointer"
                        >
                          {item.isVisible ? (
                            <Eye className="h-3.5 w-3.5 text-emerald-300" />
                          ) : (
                            <EyeOff className="h-3.5 w-3.5 text-amber-300" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setServices({
                              ...services,
                              items: services.items.filter((_, i) => i !== idx),
                            })
                          }
                          className="rounded-lg border border-rose-400/30 px-2.5 py-1.5 text-rose-300 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <MediaUploadField
                      label="Card cover image"
                      accept="image/*"
                      value={item.imageUrl || ""}
                      onUploaded={(url) => {
                        const next = [...services.items];
                        next[idx] = { ...item, imageUrl: url };
                        setServices({ ...services, items: next });
                      }}
                      onError={setErrorMsg}
                    />
                    <div className="grid grid-cols-2 gap-2">
                      {item.features.map((f, fi) => (
                        <Field
                          key={fi}
                          label={`Highlight ${fi + 1}`}
                          value={f.label}
                          onChange={(v) => {
                            const features = [...item.features];
                            features[fi] = { ...f, label: v };
                            const next = [...services.items];
                            next[idx] = { ...item, features };
                            setServices({ ...services, items: next });
                          }}
                        />
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              <button
                type="button"
                disabled={saving}
                onClick={() => void saveCmsSection("services", services, "Services Settings")}
                className="inline-flex items-center gap-2 rounded-full bg-[#F5C724] hover:bg-[#ffd644] px-5 py-2.5 text-xs font-bold text-[#081116] cursor-pointer"
              >
                <Save className="h-4 w-4" />
                <span>Save changes</span>
              </button>
            </div>
          )}

          {/* STEP 3: MEMBERSHIP SECTION */}
          {step === "membership" && membership && (
            <div className="rounded-3xl border border-white/15 bg-[#081116]/85 p-6 space-y-5">
              <h3 className="text-lg font-semibold text-[#F4F6F5]">
                Membership Section (4 Metallic Pass Tiers)
              </h3>

              <div className="grid grid-cols-1 @lg:grid-cols-3 gap-4 text-xs">
                <label className="space-y-1">
                  <span className="text-[#B5C7BF]">Heading</span>
                  <input
                    value={membership.heading}
                    onChange={(e) => setMembership({ ...membership, heading: e.target.value })}
                    className="w-full rounded-xl border border-white/15 bg-[#0f1e26] px-3 py-2 text-white"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[#B5C7BF]">Subheading</span>
                  <input
                    value={membership.subheading}
                    onChange={(e) => setMembership({ ...membership, subheading: e.target.value })}
                    className="w-full rounded-xl border border-white/15 bg-[#0f1e26] px-3 py-2 text-white"
                  />
                </label>
                <MediaUploadField
                  label="Background image (optional)"
                  accept="image/*"
                  value={membership.backgroundImageUrl || ""}
                  onUploaded={(url) =>
                    setMembership({ ...membership, backgroundImageUrl: url })
                  }
                  onError={reportError}
                />
              </div>

              <div className="grid grid-cols-1 @lg:grid-cols-2 gap-4 text-xs">
                {(membership.tiers || []).map((tier, idx) => (
                  <div
                    key={tier.id}
                    className="rounded-2xl border border-white/10 bg-[#0f1e26] p-4 space-y-2.5"
                  >
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        value={tier.tierLabel}
                        onChange={(e) => {
                          const next = [...membership.tiers];
                          next[idx] = { ...tier, tierLabel: e.target.value };
                          setMembership({ ...membership, tiers: next });
                        }}
                        placeholder="Plan label"
                        className="rounded-lg bg-[#081116] px-2.5 py-1.5 text-[#F5C724] font-bold"
                      />
                      <input
                        value={tier.title}
                        onChange={(e) => {
                          const next = [...membership.tiers];
                          next[idx] = { ...tier, title: e.target.value };
                          setMembership({ ...membership, tiers: next });
                        }}
                        placeholder="Plan name"
                        className="rounded-lg bg-[#081116] px-2.5 py-1.5 text-white font-bold"
                      />
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <input
                        value={tier.price}
                        onChange={(e) => {
                          const next = [...membership.tiers];
                          next[idx] = { ...tier, price: e.target.value };
                          setMembership({ ...membership, tiers: next });
                        }}
                        placeholder="Price"
                        className="rounded-lg bg-[#081116] px-2.5 py-1.5 text-white"
                      />
                      <input
                        value={tier.period}
                        onChange={(e) => {
                          const next = [...membership.tiers];
                          next[idx] = { ...tier, period: e.target.value };
                          setMembership({ ...membership, tiers: next });
                        }}
                        placeholder="/month"
                        className="rounded-lg bg-[#081116] px-2.5 py-1.5 text-[#B5C7BF]"
                      />
                      <input
                        value={tier.ctaLabel}
                        onChange={(e) => {
                          const next = [...membership.tiers];
                          next[idx] = { ...tier, ctaLabel: e.target.value };
                          setMembership({ ...membership, tiers: next });
                        }}
                        placeholder="Button text"
                        className="rounded-lg bg-[#081116] px-2.5 py-1.5 text-[#F5C724]"
                      />
                    </div>
                    <input
                      value={tier.subtitle}
                      onChange={(e) => {
                        const next = [...membership.tiers];
                        next[idx] = { ...tier, subtitle: e.target.value };
                        setMembership({ ...membership, tiers: next });
                      }}
                      placeholder="Subtitle"
                      className="w-full rounded-lg bg-[#081116] px-2.5 py-1.5 text-[#B5C7BF]"
                    />
                    <Field
                      label="Button link"
                      value={tier.ctaHref}
                      onChange={(v) => {
                        const next = [...membership.tiers];
                        next[idx] = { ...tier, ctaHref: v };
                        setMembership({ ...membership, tiers: next });
                      }}
                    />
                    <textarea
                      rows={3}
                      value={(tier.perks || []).join("\n")}
                      onChange={(e) => {
                        const next = [...membership.tiers];
                        next[idx] = {
                          ...tier,
                          perks: e.target.value
                            .split("\n")
                            .map((s) => s.trim())
                            .filter(Boolean),
                        };
                        setMembership({ ...membership, tiers: next });
                      }}
                      placeholder="Benefits (one per line)"
                      className="w-full rounded-lg bg-[#081116] px-2.5 py-1.5 text-white"
                    />
                  </div>
                ))}
              </div>

              <button
                type="button"
                disabled={saving}
                onClick={() =>
                  void saveCmsSection("membership_section", membership, "Membership Section")
                }
                className="inline-flex items-center gap-2 rounded-full bg-[#F5C724] hover:bg-[#ffd644] px-5 py-2.5 text-xs font-bold text-[#081116] cursor-pointer"
              >
                <Save className="h-4 w-4" />
                <span>Save changes</span>
              </button>
            </div>
          )}

          {/* STEP 4: REELS GRID (UPLOAD OR PASTE REEL LINK) */}
          {step === "reels" && reels && (
            <div className="rounded-3xl border border-white/15 bg-[#081116]/85 p-6 space-y-5">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-[#F4F6F5]">
                  Reels: upload a video or paste a reel link
                </h3>
                <button
                  type="button"
                  onClick={() =>
                    setReels({
                      ...reels,
                      items: [
                        ...reels.items,
                        {
                          id: `reel-${Date.now()}`,
                          title: "New Reel Story",
                          serviceTag: "FIFA Turf",
                          videoUrl: "",
                          posterUrl: "",
                          ctaHref: "/turf#book-slots",
                          isVisible: true,
                          sortOrder: reels.items.length + 1,
                        },
                      ],
                    })
                  }
                  className="inline-flex items-center gap-1 rounded-full border border-[#F5C724]/40 px-3 py-1.5 text-xs font-bold text-[#F5C724] cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Reel
                </button>
              </div>

              <div className="grid grid-cols-1 @lg:grid-cols-2 gap-4 text-xs">
                <label className="space-y-1">
                  <span className="text-[#B5C7BF]">Heading</span>
                  <input
                    value={reels.heading}
                    onChange={(e) => setReels({ ...reels, heading: e.target.value })}
                    className="w-full rounded-xl border border-white/15 bg-[#0f1e26] px-3 py-2 text-white"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[#B5C7BF]">Subheading</span>
                  <input
                    value={reels.subheading}
                    onChange={(e) => setReels({ ...reels, subheading: e.target.value })}
                    className="w-full rounded-xl border border-white/15 bg-[#0f1e26] px-3 py-2 text-white"
                  />
                </label>
              </div>

              <div className="space-y-4">
                {reels.items.map((reel, idx) => (
                  <div
                    key={reel.id}
                    className="rounded-2xl border border-white/10 bg-[#0f1e26] p-4 space-y-3 text-xs"
                  >
                    <div className="grid grid-cols-1 @lg:grid-cols-4 gap-3 items-center">
                      <input
                        value={reel.title}
                        onChange={(e) => {
                          const next = [...reels.items];
                          next[idx] = { ...reel, title: e.target.value };
                          setReels({ ...reels, items: next });
                        }}
                        placeholder="Reel title"
                        className="rounded-lg bg-[#081116] px-2.5 py-2 font-bold text-white"
                      />
                      <input
                        value={reel.serviceTag}
                        onChange={(e) => {
                          const next = [...reels.items];
                          next[idx] = { ...reel, serviceTag: e.target.value };
                          setReels({ ...reels, items: next });
                        }}
                        placeholder="Tag (e.g. Turf)"
                        className="rounded-lg bg-[#081116] px-2.5 py-2 text-[#F5C724]"
                      />
                      <input
                        type="number"
                        value={reel.sortOrder}
                        onChange={(e) => {
                          const next = [...reels.items];
                          next[idx] = { ...reel, sortOrder: Number(e.target.value) || 0 };
                          setReels({ ...reels, items: next });
                        }}
                        placeholder="Order (1 = first)"
                        className="rounded-lg bg-[#081116] px-2.5 py-2 text-white"
                      />
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            const next = [...reels.items];
                            next[idx] = { ...reel, isVisible: !reel.isVisible };
                            setReels({ ...reels, items: next });
                          }}
                          className="rounded-lg border border-white/15 px-2.5 py-1.5 text-white cursor-pointer"
                        >
                          {reel.isVisible ? (
                            <Eye className="h-3.5 w-3.5 text-emerald-300" />
                          ) : (
                            <EyeOff className="h-3.5 w-3.5 text-amber-300" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setReels({
                              ...reels,
                              items: reels.items.filter((_, i) => i !== idx),
                            })
                          }
                          className="rounded-lg border border-rose-400/30 px-2.5 py-1.5 text-rose-300 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <Field
                      label="Button link (where the reel sends people)"
                      value={reel.ctaHref}
                      onChange={(v) => {
                        const next = [...reels.items];
                        next[idx] = { ...reel, ctaHref: v };
                        setReels({ ...reels, items: next });
                      }}
                    />
                    <div className="grid grid-cols-1 @lg:grid-cols-2 gap-3">
                      <MediaUploadField
                        label="Reel video (portrait)"
                        accept="video/*"
                        value={reel.videoUrl}
                        onUploaded={(url) => {
                          const next = [...reels.items];
                          next[idx] = { ...reel, videoUrl: url };
                          setReels({ ...reels, items: next });
                        }}
                        onError={setErrorMsg}
                      />
                      <MediaUploadField
                        label="Reel cover image"
                        accept="image/*"
                        value={reel.posterUrl}
                        onUploaded={(url) => {
                          const next = [...reels.items];
                          next[idx] = { ...reel, posterUrl: url };
                          setReels({ ...reels, items: next });
                        }}
                        onError={setErrorMsg}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <button
                type="button"
                disabled={saving}
                onClick={() => void saveCmsSection("reels_grid", reels, "Reels Grid")}
                className="inline-flex items-center gap-2 rounded-full bg-[#F5C724] hover:bg-[#ffd644] px-5 py-2.5 text-xs font-bold text-[#081116] cursor-pointer"
              >
                <Save className="h-4 w-4" />
                <span>Save changes</span>
              </button>
            </div>
          )}

          {/* STEP 4: FOUNDER SECTION (WITH PORTRAIT UPLOAD) */}
          {step === "founder" && founder && (
            <div className="rounded-3xl border border-white/15 bg-[#081116]/85 p-6 space-y-5">
              <h3 className="text-lg font-semibold text-[#F4F6F5]">
                Founder and About us
              </h3>
              <div className="grid grid-cols-1 @lg:grid-cols-2 gap-4 text-xs">
                <label className="space-y-1">
                  <span className="text-[#B5C7BF]">Heading (white)</span>
                  <input
                    value={founder.headingPrimary}
                    onChange={(e) => setFounder({ ...founder, headingPrimary: e.target.value })}
                    className="w-full rounded-xl border border-white/15 bg-[#0f1e26] px-3 py-2 text-white"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[#B5C7BF]">Heading (gold)</span>
                  <input
                    value={founder.headingAccent}
                    onChange={(e) => setFounder({ ...founder, headingAccent: e.target.value })}
                    className="w-full rounded-xl border border-white/15 bg-[#0f1e26] px-3 py-2 text-white"
                  />
                </label>
                <label className="space-y-1 @lg:col-span-2">
                  <span className="text-[#B5C7BF]">About the founder</span>
                  <textarea
                    rows={3}
                    value={founder.bio}
                    onChange={(e) => setFounder({ ...founder, bio: e.target.value })}
                    className="w-full rounded-xl border border-white/15 bg-[#0f1e26] px-3 py-2 text-white"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[#B5C7BF]">Founder Name</span>
                  <input
                    value={founder.founderName}
                    onChange={(e) => setFounder({ ...founder, founderName: e.target.value })}
                    className="w-full rounded-xl border border-white/15 bg-[#0f1e26] px-3 py-2 text-white"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[#B5C7BF]">Founder&apos;s role</span>
                  <input
                    value={founder.founderRole}
                    onChange={(e) => setFounder({ ...founder, founderRole: e.target.value })}
                    className="w-full rounded-xl border border-white/15 bg-[#0f1e26] px-3 py-2 text-white"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[#B5C7BF]">Title on the pass card</span>
                  <input
                    value={founder.badgeTitle}
                    onChange={(e) => setFounder({ ...founder, badgeTitle: e.target.value })}
                    className="w-full rounded-xl border border-white/15 bg-[#0f1e26] px-3 py-2 text-white"
                  />
                </label>
                <MediaUploadField
                  label="Founder photo"
                  accept="image/*"
                  value={founder.portraitUrl}
                  onUploaded={(url) => setFounder({ ...founder, portraitUrl: url })}
                  onError={setErrorMsg}
                />
                <label className="space-y-1">
                  <span className="text-[#B5C7BF]">About us button text</span>
                  <input
                    value={founder.aboutCtaLabel}
                    onChange={(e) => setFounder({ ...founder, aboutCtaLabel: e.target.value })}
                    className="w-full rounded-xl border border-white/15 bg-[#0f1e26] px-3 py-2 text-white"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[#B5C7BF]">Location</span>
                  <input
                    value={founder.locationText}
                    onChange={(e) => setFounder({ ...founder, locationText: e.target.value })}
                    className="w-full rounded-xl border border-white/15 bg-[#0f1e26] px-3 py-2 text-white"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[#B5C7BF]">About page big title</span>
                  <input
                    value={founder.aboutHeroTitle || ""}
                    onChange={(e) => setFounder({ ...founder, aboutHeroTitle: e.target.value })}
                    placeholder="PORUNAI"
                    className="w-full rounded-xl border border-white/15 bg-[#0f1e26] px-3 py-2 text-[#F5C724]"
                  />
                </label>
                <label className="space-y-1 @lg:col-span-2">
                  <span className="text-[#B5C7BF]">Founder quote (top of the About page)</span>
                  <textarea
                    rows={2}
                    value={founder.founderQuote || ""}
                    onChange={(e) => setFounder({ ...founder, founderQuote: e.target.value })}
                    className="w-full rounded-xl border border-white/15 bg-[#0f1e26] px-3 py-2 text-white"
                  />
                </label>
                <label className="space-y-1 @lg:col-span-2">
                  <span className="text-[#B5C7BF]">Safety and club rules (About page)</span>
                  <textarea
                    rows={2}
                    value={founder.safetyDesc || ""}
                    onChange={(e) => setFounder({ ...founder, safetyDesc: e.target.value })}
                    className="w-full rounded-xl border border-white/15 bg-[#0f1e26] px-3 py-2 text-white"
                  />
                </label>
                <Field label="Pass card code" value={founder.badgeCode || ""} onChange={(v) => setFounder({ ...founder, badgeCode: v })} />
                <Field label="About us button goes to" value={founder.aboutCtaHref || ""} onChange={(v) => setFounder({ ...founder, aboutCtaHref: v })} />
                <Field label="Second button text" value={founder.secondaryCtaLabel || ""} onChange={(v) => setFounder({ ...founder, secondaryCtaLabel: v })} />
                <Field label="Second button goes to" value={founder.secondaryCtaHref || ""} onChange={(v) => setFounder({ ...founder, secondaryCtaHref: v })} />
                <Field wide rows={3} label="Club pillars (one per line)" value={(founder.pillars || []).join("\n")} onChange={(v) => setFounder({ ...founder, pillars: v.split("\n").map((x) => x.trim()).filter(Boolean) })} />
                <Field label="Safety title" value={founder.safetyTitle || ""} onChange={(v) => setFounder({ ...founder, safetyTitle: v })} />
                <Field label="Refund title" value={founder.refundTitle || ""} onChange={(v) => setFounder({ ...founder, refundTitle: v })} />
                <Field wide rows={2} label="Refund policy" value={founder.refundDesc || ""} onChange={(v) => setFounder({ ...founder, refundDesc: v })} />
                <Field label="Privacy title" value={founder.privacyTitle || ""} onChange={(v) => setFounder({ ...founder, privacyTitle: v })} />
                <Field wide rows={2} label="Privacy policy" value={founder.privacyDesc || ""} onChange={(v) => setFounder({ ...founder, privacyDesc: v })} />
                {(founder.socialLinks || []).map((l, i) => (
                  <React.Fragment key={l.id || i}>
                    <Field label={`Social link ${i + 1} name`} value={l.label} onChange={(v) => setFounder({ ...founder, socialLinks: founder.socialLinks.map((x, j) => (j === i ? { ...x, label: v } : x)) })} />
                    <Field label={`Social link ${i + 1} address`} value={l.href} onChange={(v) => setFounder({ ...founder, socialLinks: founder.socialLinks.map((x, j) => (j === i ? { ...x, href: v } : x)) })} />
                  </React.Fragment>
                ))}
                {(founder.milestones || []).map((m, i) => (
                  <React.Fragment key={m.id || i}>
                    <Field label={`Milestone ${i + 1} title`} value={m.title} onChange={(v) => setFounder({ ...founder, milestones: founder.milestones.map((x, j) => (j === i ? { ...x, title: v } : x)) })} />
                    <Field label={`Milestone ${i + 1} link`} value={m.href} onChange={(v) => setFounder({ ...founder, milestones: founder.milestones.map((x, j) => (j === i ? { ...x, href: v } : x)) })} />
                    <Field wide label={`Milestone ${i + 1} detail`} value={m.detail} onChange={(v) => setFounder({ ...founder, milestones: founder.milestones.map((x, j) => (j === i ? { ...x, detail: v } : x)) })} />
                  </React.Fragment>
                ))}
              </div>

              <button
                type="button"
                disabled={saving}
                onClick={() => void saveCmsSection("founder_section", founder, "Founder Section")}
                className="inline-flex items-center gap-2 rounded-full bg-[#F5C724] hover:bg-[#ffd644] px-5 py-2.5 text-xs font-bold text-[#081116] cursor-pointer"
              >
                <Save className="h-4 w-4" />
                <span>Save changes</span>
              </button>
            </div>
          )}

          {/* STEP 5: TESTIMONIALS & GBP */}
          {step === "testimonials" && (
            <div className="space-y-6">
              <div className="rounded-3xl border border-white/15 bg-[#081116]/85 p-6 space-y-4">
                <h3 className="text-lg font-semibold text-[#F4F6F5]">Reviews section: heading, looping words and photos</h3>
                <div className="grid grid-cols-1 @lg:grid-cols-2 gap-4">
                  <Field label="Heading, line 1" value={testiCms.headingLine1} onChange={(v) => setTestiCms({ ...testiCms, headingLine1: v })} />
                  <Field label="Heading, line 2 (outlined)" value={testiCms.headingLine2} onChange={(v) => setTestiCms({ ...testiCms, headingLine2: v })} />
                  <Field
                    wide
                    rows={3}
                    label="Big looping words behind the reviews (one per line)"
                    value={testiCms.marqueeWords.join("\n")}
                    onChange={(v) => setTestiCms({ ...testiCms, marqueeWords: v.split("\n").map((x) => x.trim()).filter(Boolean) })}
                  />
                </div>
                {Object.keys(DEFAULT_TESTIMONIALS.photos).map((tag) => (
                  <MediaUploadField
                    key={tag}
                    label={`Review card photo: ${tag}`}
                    accept="image/*"
                    value={testiCms.photos[tag] || ""}
                    onUploaded={(url) => setTestiCms({ ...testiCms, photos: { ...testiCms.photos, [tag]: url } })}
                    onError={setErrorMsg}
                  />
                ))}
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void saveCmsSection("testimonials_section", testiCms, "Reviews section")}
                  className="inline-flex items-center gap-2 rounded-full bg-[#F5C724] hover:bg-[#ffd644] px-5 py-2.5 text-xs font-bold text-[#081116] cursor-pointer"
                >
                  <Save className="h-4 w-4" />
                  <span>Save changes</span>
                </button>
              </div>

              <div className="rounded-3xl border border-white/15 bg-[#081116]/85 p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h3 className="text-lg font-semibold text-[#F4F6F5]">
                    Customer reviews
                  </h3>
                  <button
                    type="button"
                    disabled={syncingGbp}
                    onClick={() => void syncGoogleReviews()}
                    className="inline-flex items-center gap-2 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-4 py-2 text-xs font-bold text-emerald-300 cursor-pointer"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${syncingGbp ? "animate-spin" : ""}`} />
                    <span>Sync Google Reviews Now</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 @sm:grid-cols-3 gap-3">
                  {(
                    [
                      { id: "GOOGLE_ONLY", label: "Google reviews only" },
                      { id: "MANUAL_ONLY", label: "Reviews I add by hand" },
                      { id: "BOTH_HYBRID", label: "Both Google and my own" },
                    ] as const
                  ).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() =>
                        setTSettings({ ...tSettings, testimonials_source_mode: m.id })
                      }
                      className={`rounded-2xl border p-3.5 text-left text-xs font-bold transition cursor-pointer ${
                        tSettings.testimonials_source_mode === m.id
                          ? "border-[#F5C724] bg-[#122B21] text-[#F5C724]"
                          : "border-white/10 bg-[#0f1e26] text-[#B5C7BF]"
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 @lg:grid-cols-4 gap-4 text-xs">
                  <label className="space-y-1">
                    <span className="text-[#B5C7BF]">Google Business account ID</span>
                    <input
                      value={tSettings.gbp_account_id}
                      onChange={(e) =>
                        setTSettings({ ...tSettings, gbp_account_id: e.target.value })
                      }
                      placeholder="e.g. accounts/123"
                      className="w-full rounded-xl border border-white/15 bg-[#0f1e26] px-3 py-2 text-white"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[#B5C7BF]">Google Business location ID</span>
                    <input
                      value={tSettings.gbp_location_id}
                      onChange={(e) =>
                        setTSettings({ ...tSettings, gbp_location_id: e.target.value })
                      }
                      placeholder="e.g. locations/456"
                      className="w-full rounded-xl border border-white/15 bg-[#0f1e26] px-3 py-2 text-white"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[#B5C7BF]">Link for &ldquo;Write a review&rdquo;</span>
                    <input
                      value={tSettings.gbp_place_review_url}
                      onChange={(e) =>
                        setTSettings({ ...tSettings, gbp_place_review_url: e.target.value })
                      }
                      className="w-full rounded-xl border border-white/15 bg-[#0f1e26] px-3 py-2 text-white"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[#B5C7BF]">Show reviews with at least this many stars</span>
                    <select
                      value={tSettings.gbp_min_star_filter}
                      onChange={(e) =>
                        setTSettings({
                          ...tSettings,
                          gbp_min_star_filter: Number(e.target.value),
                        })
                      }
                      className="w-full rounded-xl border border-white/15 bg-[#0f1e26] px-3 py-2 text-white"
                    >
                      <option value={4}>4★ and above</option>
                      <option value={5}>5★ only</option>
                    </select>
                  </label>
                </div>

                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void saveTestimonialSettings()}
                  className="inline-flex items-center gap-2 rounded-full bg-[#F5C724] hover:bg-[#ffd644] px-5 py-2.5 text-xs font-bold text-[#081116] cursor-pointer"
                >
                  <Save className="h-4 w-4" />
                  <span>Save changes</span>
                </button>
              </div>

              <form
                onSubmit={addManualReview}
                className="rounded-3xl border border-white/15 bg-[#081116]/85 p-6 space-y-4 text-xs"
              >
                <div className="font-bold text-white">Add Manual Curated Review</div>
                <div className="grid grid-cols-1 @lg:grid-cols-4 gap-3">
                  <input
                    required
                    value={newRevName}
                    onChange={(e) => setNewRevName(e.target.value)}
                    placeholder="Reviewer name"
                    className="rounded-xl border border-white/15 bg-[#0f1e26] px-3 py-2 text-white"
                  />
                  <input
                    value={newRevSub}
                    onChange={(e) => setNewRevSub(e.target.value)}
                    placeholder="Reviewer's role"
                    className="rounded-xl border border-white/15 bg-[#0f1e26] px-3 py-2 text-white"
                  />
                  <select
                    value={newRevTag}
                    onChange={(e) => setNewRevTag(e.target.value)}
                    className="rounded-xl border border-white/15 bg-[#0f1e26] px-3 py-2 text-white"
                  >
                    <option>Turf</option>
                    <option>Pool</option>
                    <option>Co-Working</option>
                    <option>Banquet</option>
                    <option>Cafe</option>
                  </select>
                  <select
                    value={newRevRating}
                    onChange={(e) => setNewRevRating(Number(e.target.value))}
                    className="rounded-xl border border-white/15 bg-[#0f1e26] px-3 py-2 text-white"
                  >
                    <option value={5}>5 Stars</option>
                    <option value={4}>4 Stars</option>
                  </select>
                </div>
                <textarea
                  required
                  rows={2}
                  value={newRevQuote}
                  onChange={(e) => setNewRevQuote(e.target.value)}
                  placeholder="What they said…"
                  className="w-full rounded-xl border border-white/15 bg-[#0f1e26] px-3 py-2 text-white"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#F5C724] px-4 py-2 text-xs font-bold text-[#081116] cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Review
                </button>
              </form>

              <div className="space-y-2.5">
                {reviews.map((rev) => (
                  <div
                    key={rev.id}
                    className="rounded-2xl border border-white/10 bg-[#081116]/85 p-4 flex flex-wrap items-center justify-between gap-3 text-xs"
                  >
                    <div className="space-y-1 max-w-2xl">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-white">{rev.author_name}</span>
                        <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] text-[#F5C724]">
                          {rev.source}
                        </span>
                        <span className="rounded-full bg-[#122B21] px-2 py-0.5 text-[10px] text-emerald-300">
                          {rev.amenity_tag}
                        </span>
                      </div>
                      <p className="text-[#B5C7BF]">&ldquo;{rev.quote}&rdquo;</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void patchReview(rev.id, { is_featured: !rev.is_featured })}
                        className={`rounded-lg border px-2.5 py-1.5 cursor-pointer ${
                          rev.is_featured
                            ? "border-[#F5C724] text-[#F5C724]"
                            : "border-white/15 text-[#B5C7BF]"
                        }`}
                      >
                        <Star className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void patchReview(rev.id, { is_visible: !rev.is_visible })}
                        className="rounded-lg border border-white/15 px-2.5 py-1.5 text-white cursor-pointer"
                      >
                        {rev.is_visible ? (
                          <Eye className="h-3.5 w-3.5 text-emerald-300" />
                        ) : (
                          <EyeOff className="h-3.5 w-3.5 text-amber-300" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => void deleteReview(rev.id)}
                        className="rounded-lg border border-rose-400/30 px-2.5 py-1.5 text-rose-300 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* STEP 6: FOOTER & SUBSCRIBERS */}
          {step === "footer" && footer && (
            <div className="space-y-6">
              <div className="rounded-3xl border border-white/15 bg-[#081116]/85 p-6 space-y-4 text-xs">
                <h3 className="text-lg font-semibold text-[#F4F6F5]">
                  Footer
                </h3>
                <div className="grid grid-cols-1 @lg:grid-cols-2 gap-4">
                  <label className="space-y-1">
                    <span className="text-[#B5C7BF]">Club tagline</span>
                    <input
                      value={footer.tagline}
                      onChange={(e) => setFooter({ ...footer, tagline: e.target.value })}
                      className="w-full rounded-xl border border-white/15 bg-[#0f1e26] px-3 py-2 text-white"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[#B5C7BF]">Opening hours and location</span>
                    <input
                      value={footer.hoursLocationText}
                      onChange={(e) =>
                        setFooter({ ...footer, hoursLocationText: e.target.value })
                      }
                      className="w-full rounded-xl border border-white/15 bg-[#0f1e26] px-3 py-2 text-white"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[#B5C7BF]">Large club name</span>
                    <input
                      value={footer.wordmark}
                      onChange={(e) => setFooter({ ...footer, wordmark: e.target.value })}
                      className="w-full rounded-xl border border-white/15 bg-[#0f1e26] px-3 py-2 text-white"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[#B5C7BF]">Card button text</span>
                    <input
                      value={footer.ctaLabel}
                      onChange={(e) => setFooter({ ...footer, ctaLabel: e.target.value })}
                      className="w-full rounded-xl border border-white/15 bg-[#0f1e26] px-3 py-2 text-white"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[#B5C7BF]">Email box hint text</span>
                    <input
                      value={footer.inputPlaceholder}
                      onChange={(e) =>
                        setFooter({ ...footer, inputPlaceholder: e.target.value })
                      }
                      className="w-full rounded-xl border border-white/15 bg-[#0f1e26] px-3 py-2 text-white"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[#B5C7BF]">Small note under the email box</span>
                    <input
                      value={footer.noSpamCaption}
                      onChange={(e) => setFooter({ ...footer, noSpamCaption: e.target.value })}
                      className="w-full rounded-xl border border-white/15 bg-[#0f1e26] px-3 py-2 text-white"
                    />
                  </label>
                  <div className="@lg:col-span-2">
                    <MediaUploadField
                      label="Footer logo"
                      accept="image/*"
                      value={footer.logoUrl || ""}
                      onUploaded={(url) => setFooter({ ...footer, logoUrl: url })}
                      onError={setErrorMsg}
                    />
                  </div>
                  <Field label="Card button goes to" value={footer.ctaHref || ""} onChange={(v) => setFooter({ ...footer, ctaHref: v })} />
                  {(footer.columns || []).map((col, ci) => (
                    <div key={ci} className="space-y-2 rounded-2xl border border-white/10 bg-[#0f1e26] p-3 @lg:col-span-2">
                      <Field label={`Column ${ci + 1} title`} value={col.title} onChange={(v) => setFooter({ ...footer, columns: footer.columns.map((c, j) => (j === ci ? { ...c, title: v } : c)) })} />
                      {col.links.map((l, li) => (
                        <div key={li} className="grid grid-cols-2 gap-2">
                          <Field label="Link text" value={l.label} onChange={(v) => setFooter({ ...footer, columns: footer.columns.map((c, j) => (j === ci ? { ...c, links: c.links.map((x, k) => (k === li ? { ...x, label: v } : x)) } : c)) })} />
                          <Field label="Goes to" value={l.href} onChange={(v) => setFooter({ ...footer, columns: footer.columns.map((c, j) => (j === ci ? { ...c, links: c.links.map((x, k) => (k === li ? { ...x, href: v } : x)) } : c)) })} />
                        </div>
                      ))}
                    </div>
                  ))}
                  {(footer.socialLinks || []).map((l, i) => (
                    <React.Fragment key={i}>
                      <Field label={`Social link ${i + 1} name`} value={l.label} onChange={(v) => setFooter({ ...footer, socialLinks: footer.socialLinks.map((x, j) => (j === i ? { ...x, label: v } : x)) })} />
                      <Field label={`Social link ${i + 1} address`} value={l.href} onChange={(v) => setFooter({ ...footer, socialLinks: footer.socialLinks.map((x, j) => (j === i ? { ...x, href: v } : x)) })} />
                    </React.Fragment>
                  ))}
                </div>

                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void saveCmsSection("footer", footer, "Footer Settings")}
                  className="inline-flex items-center gap-2 rounded-full bg-[#F5C724] hover:bg-[#ffd644] px-5 py-2.5 text-xs font-bold text-[#081116] cursor-pointer"
                >
                  <Save className="h-4 w-4" />
                  <span>Save changes</span>
                </button>
              </div>

              <div className="rounded-3xl border border-white/15 bg-[#081116]/85 p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-bold text-white">
                    Club Updates Subscribers ({subscribers.length})
                  </h4>
                  <button
                    type="button"
                    onClick={exportSubscribersCsv}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#F5C724]/40 px-3.5 py-1.5 text-xs font-bold text-[#F5C724] cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5" /> Export CSV
                  </button>
                </div>

                {subscribers.length === 0 ? (
                  <p className="text-xs text-[#B5C7BF]">No subscribers yet.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-white/10 text-[#F5C724]">
                        <tr>
                          <th className="py-2 pr-4">Contact</th>
                          <th className="py-2 pr-4">Type</th>
                          <th className="py-2">Subscribed At</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/10">
                        {subscribers.map((s) => (
                          <tr key={s.id}>
                            <td className="py-2 pr-4 font-semibold text-white">{s.contact}</td>
                            <td className="py-2 pr-4 uppercase text-emerald-300">
                              {s.contact_type}
                            </td>
                            <td className="py-2 text-[#B5C7BF]">
                              {new Date(s.created_at).toLocaleString()}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}
        </>
      )}
        </div>
      </div>
    </div>
  );
}
