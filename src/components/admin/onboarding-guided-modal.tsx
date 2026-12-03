"use client";

import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { cspSafeImageSrc } from "@/lib/csp-safe-image";
import {
  type CreatorType, type OnboardingEvent, type OnboardingPhase,
  contentPhase, onboardingProgressSteps,
} from "@/lib/onboarding-steps";
import {
  User, BookOpen, GraduationCap, Music, ChevronRight, ChevronLeft,
  Upload, CheckCircle, ExternalLink, Loader2, X, Store, FileText, Link2,
} from "lucide-react";

function toSlug(title: string): string {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 55);
  return base || `book-${Date.now()}`;
}

interface BioState {
  bio: string;
  tagline: string;
  contactEmail: string;
  profileFile: File | null;
  profilePreview: string | null;
}

interface BookState {
  title: string;
  description: string;
  coverFile: File | null;
  coverPreview: string | null;
}

interface CourseState {
  title: string;
  description: string;
  moduleTitle: string;
  lessonTitle: string;
}

interface MusicState {
  title: string;
  trackUrl: string;
}

/** Sends a setup-window step event to PostHog (server-side). Never blocks the UI. */
function track(event: OnboardingEvent, step: OnboardingPhase, creatorType: CreatorType | null) {
  fetch("/api/admin/onboarding-event", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ event, step, creatorType }),
  }).catch(() => {});
}

/**
 * First-run setup window: What will you create? → first book / course / music
 * list → About you (optional) → Your site is live.
 *
 * Each step saves when it's finished, so closing the window never throws work
 * away. The content step comes first because a required bio before the first
 * book was where most new authors stopped (docs/ONBOARDING_SIMPLIFICATION_PLAN.md).
 */
export function OnboardingGuidedModal({
  show,
  authorSlug,
  standardUntil = null,
  onDismiss,
}: {
  show: boolean;
  authorSlug: string;
  standardUntil?: string | null;
  onDismiss?: () => void;
}) {
  const router = useRouter();
  const [phase, setPhase] = useState<OnboardingPhase>("type");
  const [creatorType, setCreatorType] = useState<CreatorType | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<"book" | "course" | "music" | null>(null);
  const [musicNote, setMusicNote] = useState<string | null>(null);

  const [bio, setBio] = useState<BioState>({
    bio: "",
    tagline: "",
    contactEmail: "",
    profileFile: null,
    profilePreview: null,
  });

  const [book, setBook] = useState<BookState>({
    title: "",
    description: "",
    coverFile: null,
    coverPreview: null,
  });

  const [course, setCourse] = useState<CourseState>({
    title: "",
    description: "",
    moduleTitle: "Module 1",
    lessonTitle: "Lesson 1",
  });

  const [music, setMusic] = useState<MusicState>({ title: "", trackUrl: "" });

  const profileRef = useRef<HTMLInputElement>(null);
  const coverRef = useRef<HTMLInputElement>(null);

  // One "viewed" event per screen shown (and again if they come back to it).
  useEffect(() => {
    if (show) track("onboarding_step_viewed", phase, creatorType);
    // creatorType is sent as context only; a change of type always changes phase too.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [show, phase]);

  if (!show) return null;

  const siteUrl = `https://${authorSlug}.authorloft.com`;

  // ── Close ────────────────────────────────────────────────────────────────
  // Once the first content exists, onboarding is complete on the server, so a
  // refresh swaps the dashboard to its normal view behind the closed window.

  function handleClose() {
    if (phase !== "celebration") track("onboarding_closed", phase, creatorType);
    onDismiss?.();
    if (created) router.refresh();
  }

  function closeButton(className = "") {
    if (!onDismiss) return null;
    return (
      <button onClick={handleClose} className={`p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors -mt-1 -mr-1 ${className}`} aria-label="Close">
        <X className="h-4 w-4" />
      </button>
    );
  }

  // ── Image helpers ────────────────────────────────────────────────────────

  function onProfilePick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setBio(p => ({ ...p, profileFile: file, profilePreview: URL.createObjectURL(file) }));
  }

  function onCoverPick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setBook(p => ({ ...p, coverFile: file, coverPreview: URL.createObjectURL(file) }));
  }

  // ── Step 0: creator type ─────────────────────────────────────────────────

  function handleTypeSelect(type: CreatorType) {
    track("onboarding_step_completed", "type", type);
    setCreatorType(type);
    setError(null);
    setPhase(contentPhase(type));
    // Informational field only (doesn't gate any feature) — fire-and-forget is fine.
    fetch("/api/admin/onboarding-type", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ creatorType: type }),
    }).catch(() => {});

    // A music-first signup isn't publishing books or courses — hide those nav
    // links so their live site doesn't show empty sections.
    if (type === "music") {
      fetch("/api/admin/nav-settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ navShowBooks: false, navShowCourses: false }),
      }).catch(() => {});
    }
  }

  function backToType() {
    setError(null);
    setPhase("type");
  }

  function contentDone(kind: "book" | "course" | "music") {
    track("onboarding_step_completed", kind, creatorType);
    setCreated(kind);
    setPhase("about");
  }

  // ── Create book ───────────────────────────────────────────────────────────

  async function handleCreateBook() {
    if (!book.title.trim()) {
      setError("Please enter your book's title.");
      return;
    }
    setError(null);
    setSaving(true);

    try {
      let coverImageUrl: string | undefined;
      if (book.coverFile) {
        const fd = new FormData();
        fd.append("file", book.coverFile);
        const res = await fetch("/api/admin/upload/cover", { method: "POST", body: fd });
        if (res.ok) coverImageUrl = (await res.json()).url;
      }

      // Also sets onboardingCompletedAt via existing API logic
      const res = await fetch("/api/admin/books", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title:         book.title.trim(),
          slug:          toSlug(book.title),
          description:   book.description.trim() || undefined,
          coverImageUrl: coverImageUrl            || undefined,
          isPublished:   true,
        }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? "Failed to create book. Please try again.");
      }
      contentDone("book");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  // ── Create course ─────────────────────────────────────────────────────────

  async function handleCreateCourse() {
    if (!course.title.trim()) {
      setError("Please enter your course's title.");
      return;
    }
    setError(null);
    setSaving(true);

    try {
      const res = await fetch("/api/admin/courses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title:       course.title.trim(),
          description: course.description.trim() || undefined,
          isPublished: true,
          modules: [{
            title: course.moduleTitle.trim() || "Module 1",
            lessons: [{ title: course.lessonTitle.trim() || "Lesson 1" }],
          }],
        }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? "Failed to create course. Please try again.");
      }
      contentDone("course");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  // ── Create music list ─────────────────────────────────────────────────────
  // A short version of /admin/music/new: a title and, optionally, one track
  // link. More tracks, artwork and listen links are added from Music later.

  async function handleCreateMusic() {
    if (!music.title.trim()) {
      setError("Please enter a name for your album or playlist.");
      return;
    }
    setError(null);
    setSaving(true);

    try {
      const url = music.trackUrl.trim();
      const res = await fetch("/api/admin/music", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title:       music.title.trim(),
          tracks:      url ? [{ url }] : [],
          isPublished: true,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Failed to create music list. Please try again.");
      if (Array.isArray(data.warnings) && data.warnings.length) {
        setMusicNote("That track link couldn't be used, so your list was saved without it. You can add tracks from Music.");
      }
      contentDone("music");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  // ── About you (optional) ──────────────────────────────────────────────────
  // Only the fields the author filled in are sent, so skipping a field never
  // blanks something already on their profile (e.g. a Google photo).

  async function handleSaveAbout() {
    const text = bio.bio.trim();
    const tagline = bio.tagline.trim();
    const contactEmail = bio.contactEmail.trim();
    if (!text && !tagline && !contactEmail && !bio.profileFile) {
      handleSkipAbout();
      return;
    }
    setError(null);
    setSaving(true);
    try {
      let profileImageUrl: string | undefined;
      if (bio.profileFile) {
        const fd = new FormData();
        fd.append("file", bio.profileFile);
        const res = await fetch("/api/admin/upload/profile", { method: "POST", body: fd });
        if (res.ok) profileImageUrl = (await res.json()).url;
      }
      const res = await fetch("/api/admin/branding", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(text ? { bio: text, shortBio: text.slice(0, 155) } : {}),
          ...(tagline ? { tagline } : {}),
          ...(contactEmail ? { contactEmail } : {}),
          ...(profileImageUrl ? { profileImageUrl } : {}),
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? "Couldn't save your details. Try again, or skip for now.");
      }
      track("onboarding_step_completed", "about", creatorType);
      setPhase("celebration");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Try again, or skip for now.");
    } finally {
      setSaving(false);
    }
  }

  function handleSkipAbout() {
    track("onboarding_step_skipped", "about", creatorType);
    setError(null);
    setPhase("celebration");
  }

  function handleDone() {
    router.refresh();
  }

  // ── Progress indicator helpers ──────────────────────────────────────────

  const progressPhases = onboardingProgressSteps(creatorType);
  const progressCurrent = progressPhases.indexOf(phase) + 1;
  const progressTotal   = progressPhases.length;

  const typeLabel = creatorType === "music" ? "Music" : creatorType === "course" ? "Course" : "Book";

  function changeTypeLink() {
    return (
      <button
        type="button"
        onClick={backToType}
        disabled={saving}
        className="text-xs text-gray-400 hover:text-gray-600 flex items-center gap-1 mb-4"
      >
        <ChevronLeft className="h-3 w-3" /> Change what I&apos;m creating (currently: {typeLabel})
      </button>
    );
  }

  function publishButton(onClick: () => void) {
    return (
      <button
        onClick={onClick}
        disabled={saving}
        className="w-full py-3 px-4 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl text-sm flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
      >
        {saving ? (
          <><Loader2 className="h-4 w-4 animate-spin" /> Publishing...</>
        ) : (
          <>Publish My Site <ChevronRight className="h-4 w-4" /></>
        )}
      </button>
    );
  }

  // ── Phase: creator type ─────────────────────────────────────────────────

  if (phase === "type") {
    return (
      <Shell>
        <div className="p-8">
          <div className="flex items-start justify-between mb-0">
            {closeButton("ml-auto")}
          </div>

          <p className="text-xs font-semibold text-blue-600 uppercase tracking-wide mb-1">
            Welcome to AuthorLoft
          </p>
          <h2 className="text-2xl font-bold text-gray-900">What will you create first?</h2>
          <p className="text-sm text-gray-500 mt-1 mb-6">
            Two quick steps and your site is live. You can add more later — nothing here is locked in.
          </p>
          {standardUntil && (
            <p className="-mt-3 mb-6 rounded-lg bg-blue-50 border border-blue-200 px-3 py-2 text-xs text-blue-800">
              🎁 You&apos;re on the Standard plan, free, until <strong>{standardUntil}</strong>. Then your account moves to Free automatically. Nothing is deleted.
            </p>
          )}

          <div className="space-y-3">
            <TypeOption
              icon={BookOpen}
              title="A book"
              desc="Sell eBooks, audiobooks, or print direct to readers."
              onClick={() => handleTypeSelect("book")}
            />
            <TypeOption
              icon={GraduationCap}
              title="A course"
              desc="Teach what you know — modules, lessons, video, and downloads."
              onClick={() => handleTypeSelect("course")}
            />
            <TypeOption
              icon={Music}
              title="Music"
              desc="Organize your Suno tracks and playlists — plus Spotify, YouTube, Donna, and more."
              onClick={() => handleTypeSelect("music")}
            />
          </div>
        </div>
      </Shell>
    );
  }

  // ── Phase: First Book ────────────────────────────────────────────────────

  if (phase === "book") {
    return (
      <Shell>
        <div className="p-8">
          <div className="flex items-start justify-between mb-0">
            <StepProgress current={progressCurrent} total={progressTotal} />
            {closeButton()}
          </div>

          <h2 className="text-2xl font-bold text-gray-900">Add your first book</h2>
          <p className="text-sm text-gray-500 mt-1 mb-3">
            Only the title is needed now. It appears on your live site straight away.
          </p>
          {changeTypeLink()}

          {/* Book title */}
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Book Title <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={book.title}
              onChange={e => setBook(p => ({ ...p, title: e.target.value }))}
              maxLength={200}
              placeholder="Enter your book title"
              autoFocus
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Cover image */}
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Cover Image <span className="text-gray-400 font-normal">(optional — you can add it later)</span>
            </label>
            <div
              onClick={() => coverRef.current?.click()}
              className="border-2 border-dashed border-gray-300 rounded-xl p-6 text-center cursor-pointer hover:border-blue-400 hover:bg-blue-50 transition-colors"
            >
              {book.coverPreview ? (
                <div className="flex items-center justify-center gap-4">
                  <img src={cspSafeImageSrc(book.coverPreview)} alt="Cover preview" className="max-h-40 rounded-lg shadow-sm" />
                </div>
              ) : (
                <>
                  <Upload className="h-8 w-8 text-gray-400 mx-auto mb-2" />
                  <p className="text-sm text-gray-600 font-medium">Click to upload book cover</p>
                  <p className="text-xs text-gray-400 mt-1">JPG, PNG, WebP · max 5 MB</p>
                </>
              )}
            </div>
            {book.coverPreview && (
              <button
                type="button"
                onClick={() => coverRef.current?.click()}
                className="mt-2 text-xs text-blue-600 hover:text-blue-700"
              >
                Change image
              </button>
            )}
            <input
              ref={coverRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              className="hidden"
              onChange={onCoverPick}
            />
          </div>

          {/* Description */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Description <span className="text-gray-400 font-normal">(optional)</span>
            </label>
            <textarea
              value={book.description}
              onChange={e => setBook(p => ({ ...p, description: e.target.value }))}
              rows={4}
              maxLength={2000}
              placeholder="A compelling summary to hook readers..."
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
            />
          </div>

          {error && <ErrorBanner message={error} />}
          {publishButton(handleCreateBook)}

          <p className="text-center text-xs text-gray-400 mt-3">
            You can add more books, update details, and upload files after publishing.
          </p>
        </div>
      </Shell>
    );
  }

  // ── Phase: First Course ──────────────────────────────────────────────────

  if (phase === "course") {
    return (
      <Shell>
        <div className="p-8">
          <div className="flex items-start justify-between mb-0">
            <StepProgress current={progressCurrent} total={progressTotal} />
            {closeButton()}
          </div>

          <h2 className="text-2xl font-bold text-gray-900">Add your first course</h2>
          <p className="text-sm text-gray-500 mt-1 mb-3">
            Only the title is needed now — add more modules, lessons, and video anytime from Courses.
          </p>
          {changeTypeLink()}

          {/* Course title */}
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Course Title <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={course.title}
              onChange={e => setCourse(p => ({ ...p, title: e.target.value }))}
              maxLength={200}
              placeholder="e.g. The Software Development Lifecycle"
              autoFocus
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Description */}
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Description <span className="text-gray-400 font-normal">(optional)</span>
            </label>
            <textarea
              value={course.description}
              onChange={e => setCourse(p => ({ ...p, description: e.target.value }))}
              rows={3}
              maxLength={2000}
              placeholder="What will students learn?"
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
            />
          </div>

          {/* First module + lesson */}
          <div className="mb-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                First Module
              </label>
              <input
                type="text"
                value={course.moduleTitle}
                onChange={e => setCourse(p => ({ ...p, moduleTitle: e.target.value }))}
                maxLength={150}
                placeholder="Module 1"
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                First Lesson
              </label>
              <input
                type="text"
                value={course.lessonTitle}
                onChange={e => setCourse(p => ({ ...p, lessonTitle: e.target.value }))}
                maxLength={150}
                placeholder="Lesson 1"
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          {error && <ErrorBanner message={error} />}
          {publishButton(handleCreateCourse)}

          <p className="text-center text-xs text-gray-400 mt-3">
            You can add more modules, lessons, and video after publishing.
          </p>
        </div>
      </Shell>
    );
  }

  // ── Phase: First music list ──────────────────────────────────────────────

  if (phase === "music") {
    return (
      <Shell>
        <div className="p-8">
          <div className="flex items-start justify-between mb-0">
            <StepProgress current={progressCurrent} total={progressTotal} />
            {closeButton()}
          </div>

          <h2 className="text-2xl font-bold text-gray-900">Add your first album or playlist</h2>
          <p className="text-sm text-gray-500 mt-1 mb-3">
            Only the name is needed now — add more tracks, artwork, and listen links anytime from Music.
          </p>
          {changeTypeLink()}

          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Album or Playlist Name <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={music.title}
              onChange={e => setMusic(p => ({ ...p, title: e.target.value }))}
              maxLength={200}
              placeholder="e.g. Summer Sessions"
              autoFocus
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              First Track Link <span className="text-gray-400 font-normal">(optional)</span>
            </label>
            <div className="relative">
              <Link2 className="h-4 w-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="url"
                value={music.trackUrl}
                onChange={e => setMusic(p => ({ ...p, trackUrl: e.target.value }))}
                placeholder="https://suno.com/song/… or a YouTube / Spotify link"
                className="w-full border border-gray-300 rounded-lg pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <p className="text-xs text-gray-400 mt-1">We fill in the track name and artwork from the link.</p>
          </div>

          {error && <ErrorBanner message={error} />}
          {publishButton(handleCreateMusic)}
        </div>
      </Shell>
    );
  }

  // ── Phase: About you (optional) ──────────────────────────────────────────

  if (phase === "about") {
    return (
      <Shell>
        <div className="p-8">
          <div className="flex items-start justify-between mb-0">
            <StepProgress current={progressCurrent} total={progressTotal} />
            {closeButton()}
          </div>

          <p className="text-xs font-semibold text-green-600 uppercase tracking-wide mb-1 flex items-center gap-1">
            <CheckCircle className="h-3.5 w-3.5" /> Your {typeLabel.toLowerCase()} is published
          </p>
          <h2 className="text-2xl font-bold text-gray-900">Tell visitors about yourself</h2>
          <p className="text-sm text-gray-500 mt-1 mb-5">
            Optional — fill in what you have now, or skip and do it later from Branding.
          </p>

          {/* Profile photo */}
          <div className="mb-5">
            <label className="block text-sm font-medium text-gray-700 mb-2">Profile Photo</label>
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => profileRef.current?.click()}
                className="w-20 h-20 rounded-full bg-gray-100 border-2 border-dashed border-gray-300 flex items-center justify-center overflow-hidden hover:border-blue-400 transition-colors flex-shrink-0"
                aria-label="Upload profile photo"
              >
                {bio.profilePreview ? (
                  <img src={cspSafeImageSrc(bio.profilePreview)} alt="Profile preview" className="w-full h-full object-cover" />
                ) : (
                  <User className="h-8 w-8 text-gray-400" />
                )}
              </button>
              <div>
                <button
                  type="button"
                  onClick={() => profileRef.current?.click()}
                  className="text-sm text-blue-600 hover:text-blue-700 font-medium flex items-center gap-1"
                >
                  <Upload className="h-3.5 w-3.5" />
                  {bio.profilePreview ? "Change photo" : "Upload photo"}
                </button>
                <p className="text-xs text-gray-400 mt-0.5">JPG, PNG, WebP · max 5 MB</p>
              </div>
            </div>
            <input
              ref={profileRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              className="hidden"
              onChange={onProfilePick}
            />
          </div>

          {/* Bio */}
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-1">About You</label>
            <textarea
              value={bio.bio}
              onChange={e => setBio(p => ({ ...p, bio: e.target.value }))}
              rows={3}
              maxLength={1000}
              placeholder="A sentence or two is plenty — who you are and what you create."
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
            />
            <p className="text-xs text-gray-400 mt-1 text-right">{bio.bio.length}/1000</p>
          </div>

          {/* Tagline */}
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-1">Tagline</label>
            <input
              type="text"
              value={bio.tagline}
              onChange={e => setBio(p => ({ ...p, tagline: e.target.value }))}
              maxLength={100}
              placeholder="e.g. Award-winning author of gripping thrillers"
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Contact email */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-1">Contact Email</label>
            <input
              type="email"
              value={bio.contactEmail}
              onChange={e => setBio(p => ({ ...p, contactEmail: e.target.value }))}
              placeholder="hello@example.com"
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <p className="text-xs text-gray-400 mt-1">Shown on your contact page for enquiries.</p>
          </div>

          {error && <ErrorBanner message={error} />}

          <div className="flex gap-3">
            <button
              onClick={handleSkipAbout}
              disabled={saving}
              className="py-3 px-4 border border-gray-300 text-gray-700 font-medium rounded-xl text-sm hover:bg-gray-50 disabled:opacity-50 transition-colors"
            >
              Skip for now
            </button>
            <button
              onClick={handleSaveAbout}
              disabled={saving}
              className="flex-1 py-3 px-4 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl text-sm flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
            >
              {saving ? (
                <><Loader2 className="h-4 w-4 animate-spin" /> Saving...</>
              ) : (
                <>Save and finish <ChevronRight className="h-4 w-4" /></>
              )}
            </button>
          </div>
        </div>
      </Shell>
    );
  }

  // ── Phase: Celebration ───────────────────────────────────────────────────

  const headline = created === "course"
    ? "Your course is live!"
    : created === "music"
    ? "Your music is live!"
    : "Your author site is live!";

  return (
    <Shell>
      <div className="p-8 text-center">
        <div className="text-5xl mb-4">🎉</div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">{headline}</h2>
        <p className="text-gray-500 text-sm mb-4">
          Your audience can now discover you at:
        </p>
        <a
          href={siteUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-blue-600 hover:text-blue-700 font-medium text-sm mb-8 bg-blue-50 px-4 py-2 rounded-lg break-all"
        >
          {siteUrl} <ExternalLink className="h-3.5 w-3.5 flex-shrink-0" />
        </a>

        {musicNote && (
          <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 mb-6 -mt-4">{musicNote}</p>
        )}

        <div className="flex flex-col gap-3">
          <a
            href={siteUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full py-3 px-4 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl text-sm transition-colors"
          >
            View My Site
          </a>
          <button
            onClick={handleDone}
            className="w-full py-3 px-4 border border-gray-300 text-gray-700 font-medium rounded-xl text-sm hover:bg-gray-50 transition-colors"
          >
            Go to Dashboard
          </button>
        </div>

        <div className="mt-6 pt-6 border-t border-gray-100 text-left">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">Next steps (optional)</p>
          <ul className="space-y-2">
            {[
              created === "book"  && { icon: FileText, text: "Upload a DOCX manuscript and auto-convert it to ePub (Format tab)" },
              created === "music" && { icon: Music,    text: "Add more tracks, artwork and listen links (Music)" },
              created !== "music" && { icon: Store,    text: "List in the AuthorLoft Bookstore (STANDARD+ feature)" },
              { icon: User, text: "Connect Stripe to sell directly" },
            ].filter(Boolean).map((item) => {
              const { icon: Icon, text } = item as { icon: React.ElementType; text: string };
              return (
                <li key={text} className="flex items-center gap-2 text-xs text-gray-500">
                  <Icon className="h-3.5 w-3.5 text-gray-400 flex-shrink-0" />
                  {text}
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </Shell>
  );
}

// ── Shared sub-components ─────────────────────────────────────────────────────

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[92vh] overflow-y-auto">
        {children}
        {/* On every screen. New tab, so the setup window stays where they left it. */}
        <p className="px-8 pb-6 -mt-2 text-center text-xs text-gray-400">
          Need a hand?{" "}
          <a
            href="/admin/help?tab=contact&topic=setup"
            target="_blank"
            rel="noopener noreferrer"
            className="text-blue-600 hover:text-blue-700 underline underline-offset-2"
          >
            Ask us
          </a>
        </p>
      </div>
    </div>
  );
}

function TypeOption({
  icon: Icon,
  title,
  desc,
  onClick,
}: {
  icon: React.ElementType;
  title: string;
  desc: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full flex items-start gap-3 p-4 border border-gray-200 rounded-xl text-left hover:border-blue-400 hover:bg-blue-50 transition-colors"
    >
      <div className="w-9 h-9 rounded-lg bg-blue-50 flex items-center justify-center flex-shrink-0">
        <Icon className="h-4.5 w-4.5 text-blue-600" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-gray-900">{title}</p>
        <p className="text-xs text-gray-500 mt-0.5">{desc}</p>
      </div>
      <ChevronRight className="h-4 w-4 text-gray-300 flex-shrink-0 mt-1" />
    </button>
  );
}

function StepProgress({ current, total }: { current: number; total: number }) {
  return (
    <div className="flex items-center gap-3 mb-6">
      {Array.from({ length: total }, (_, i) => {
        const n = i + 1;
        const done = n < current;
        const active = n === current;
        return (
          <div key={n} className="flex items-center gap-1.5">
            <div
              className={`w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0
                ${done   ? "bg-green-500" : active ? "bg-blue-600" : "bg-gray-200"}`}
            >
              {done ? (
                <CheckCircle className="h-3.5 w-3.5 text-white" />
              ) : (
                <span className={`text-xs font-bold ${active ? "text-white" : "text-gray-400"}`}>{n}</span>
              )}
            </div>
            {i < total - 1 && (
              <div className={`w-12 h-1 rounded-full ${done || active ? "bg-blue-600" : "bg-gray-200"}`} />
            )}
          </div>
        );
      })}
      <span className="text-xs text-gray-400 ml-1">Step {current} of {total}</span>
    </div>
  );
}

function ErrorBanner({ message }: { message: string }) {
  return (
    <div className="mb-4 px-4 py-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
      {message}
    </div>
  );
}
