"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  ArrowUp,
  ArrowDown,
  Eye,
  Plus,
  Trash2,
  Upload,
  Check,
  Save,
} from "lucide-react";
import {
  AdminCard,
  AdminPageHeader,
} from "@/components/admin/AdminPrimitives";
import type { HeroCampaign } from "@/types/store";
import type {
  GlobalSeoConfig,
  HomepageLayoutConfig,
  NavigationConfig,
} from "@/lib/services/storefront";
import type { InfoPageContent } from "@/data/policies";

type CmsTab =
  | "hero"
  | "announcements"
  | "layout"
  | "navigation"
  | "policies"
  | "seo";

export default function AdminStorefrontCmsPage() {
  const [tab, setTab] = useState<CmsTab>("hero");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const [heroCampaigns, setHeroCampaigns] = useState<HeroCampaign[]>([]);
  const [announcements, setAnnouncements] = useState<string[]>([]);
  const [homepageLayout, setHomepageLayout] =
    useState<HomepageLayoutConfig | null>(null);
  const [navigation, setNavigation] = useState<NavigationConfig | null>(null);
  const [infoPages, setInfoPages] = useState<Record<string, InfoPageContent>>(
    {}
  );
  const [activePolicySlug, setActivePolicySlug] = useState("about");
  const [globalSeo, setGlobalSeo] = useState<GlobalSeoConfig>({
    title: "",
    description: "",
    ogImage: "",
  });

  const loadConfig = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/storefront");
      if (res.ok) {
        const d = (await res.json()) as {
          config: Record<string, { draft: unknown }>;
        };
        if (d.config.hero_campaigns)
          setHeroCampaigns(d.config.hero_campaigns.draft as HeroCampaign[]);
        if (d.config.announcements)
          setAnnouncements(d.config.announcements.draft as string[]);
        if (d.config.homepage_layout)
          setHomepageLayout(
            d.config.homepage_layout.draft as HomepageLayoutConfig
          );
        if (d.config.navigation)
          setNavigation(d.config.navigation.draft as NavigationConfig);
        if (d.config.info_pages)
          setInfoPages(
            d.config.info_pages.draft as Record<string, InfoPageContent>
          );
        if (d.config.global_seo)
          setGlobalSeo(d.config.global_seo.draft as GlobalSeoConfig);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const id = window.setTimeout(() => {
      void loadConfig();
    }, 0);
    return () => window.clearTimeout(id);
  }, [loadConfig]);

  const flash = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(null), 3200);
  };

  const uploadBanner = async (file: File, onDone: (url: string) => void) => {
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
    if (res.ok) {
      const d = (await res.json()) as { url: string };
      onDone(d.url);
    }
  };

  const saveKey = async (
    key: string,
    value: unknown,
    mode: "draft" | "publish"
  ) => {
    setSaving(true);
    try {
      const res = await fetch("/api/admin/storefront", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key, value, mode }),
      });
      const d = (await res.json()) as { error?: string };
      if (!res.ok) {
        flash(d.error || "Failed to save");
      } else {
        flash(
          mode === "publish"
            ? "Published live to customer storefront"
            : "Draft saved — click Preview Draft to inspect"
        );
      }
    } finally {
      setSaving(false);
    }
  };

  const currentTabPayload = (): { key: string; value: unknown } | null => {
    if (tab === "hero") return { key: "hero_campaigns", value: heroCampaigns };
    if (tab === "announcements")
      return { key: "announcements", value: announcements };
    if (tab === "layout" && homepageLayout)
      return { key: "homepage_layout", value: homepageLayout };
    if (tab === "navigation" && navigation)
      return { key: "navigation", value: navigation };
    if (tab === "policies") return { key: "info_pages", value: infoPages };
    if (tab === "seo") return { key: "global_seo", value: globalSeo };
    return null;
  };

  const handleSave = (mode: "draft" | "publish") => {
    const payload = currentTabPayload();
    if (!payload) return;
    saveKey(payload.key, payload.value, mode);
  };

  if (loading) {
    return (
      <div className="py-16 text-center text-xs text-neutral-500">
        Loading Storefront CMS...
      </div>
    );
  }

  return (
    <div>
      <AdminPageHeader
        title="Storefront & Content CMS"
        description="Edit homepage banners, section order, announcements, policies, and SEO without modifying code."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <a
              href="/?preview=1"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-md border border-neutral-200 bg-white px-3 py-2 text-xs font-medium hover:border-neutral-400 dark:border-neutral-800 dark:bg-neutral-900"
            >
              <Eye className="h-3.5 w-3.5" />
              <span>Preview Draft</span>
            </a>
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSave("draft")}
              className="inline-flex items-center gap-1.5 rounded-md border border-neutral-300 bg-white px-3 py-2 text-xs font-medium hover:bg-neutral-50 dark:border-neutral-700 dark:bg-neutral-900 cursor-pointer"
            >
              <Save className="h-3.5 w-3.5" />
              <span>Save Draft</span>
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSave("publish")}
              className="rounded-md bg-neutral-950 px-4 py-2 text-xs font-medium text-white hover:bg-neutral-800 dark:bg-white dark:text-neutral-950 cursor-pointer"
            >
              Publish Live
            </button>
          </div>
        }
      />

      {notice && (
        <div className="mb-4 flex items-center gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs text-emerald-700">
          <Check className="h-3.5 w-3.5" />
          <span>{notice}</span>
        </div>
      )}

      <div className="mb-5 flex flex-wrap gap-1.5 border-b border-neutral-200 pb-3 dark:border-neutral-800">
        {(
          [
            { id: "hero", label: "Hero Banners" },
            { id: "announcements", label: "Announcement Bar" },
            { id: "layout", label: "Sections & Brand Story" },
            { id: "navigation", label: "Navigation & Socials" },
            { id: "policies", label: "Pages & Policies" },
            { id: "seo", label: "Global SEO" },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer ${
              tab === t.id
                ? "bg-neutral-950 text-white dark:bg-white dark:text-neutral-950"
                : "text-neutral-600 hover:bg-neutral-100 dark:text-neutral-400 dark:hover:bg-neutral-900"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB 1: Hero Campaigns */}
      {tab === "hero" && (
        <div className="space-y-4">
          {heroCampaigns.map((camp, idx) => (
            <AdminCard key={camp.id} className="p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
                  Hero Slide #{idx + 1}
                </h3>
                {heroCampaigns.length > 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      setHeroCampaigns((prev) =>
                        prev.filter((_, i) => i !== idx)
                      )
                    }
                    className="text-red-600 text-xs hover:underline cursor-pointer"
                  >
                    Remove Slide
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[11px] text-neutral-500">
                    Eyebrow
                  </label>
                  <input
                    value={camp.eyebrow}
                    onChange={(e) =>
                      setHeroCampaigns((prev) =>
                        prev.map((c, i) =>
                          i === idx ? { ...c, eyebrow: e.target.value } : c
                        )
                      )
                    }
                    className="h-9 w-full rounded border border-neutral-200 px-3 text-xs dark:border-neutral-700 dark:bg-neutral-900"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] text-neutral-500">
                    Headline
                  </label>
                  <input
                    value={camp.headline}
                    onChange={(e) =>
                      setHeroCampaigns((prev) =>
                        prev.map((c, i) =>
                          i === idx ? { ...c, headline: e.target.value } : c
                        )
                      )
                    }
                    className="h-9 w-full rounded border border-neutral-200 px-3 text-xs font-semibold dark:border-neutral-700 dark:bg-neutral-900"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-[11px] text-neutral-500">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={camp.subheadline}
                  onChange={(e) =>
                    setHeroCampaigns((prev) =>
                      prev.map((c, i) =>
                        i === idx ? { ...c, subheadline: e.target.value } : c
                      )
                    )
                  }
                  className="w-full rounded border border-neutral-200 p-2.5 text-xs dark:border-neutral-700 dark:bg-neutral-900"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[11px] text-neutral-500">
                    Primary CTA Label & URL
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      value={camp.ctaLabel}
                      onChange={(e) =>
                        setHeroCampaigns((prev) =>
                          prev.map((c, i) =>
                            i === idx ? { ...c, ctaLabel: e.target.value } : c
                          )
                        )
                      }
                      className="h-9 rounded border border-neutral-200 px-2.5 text-xs dark:border-neutral-700 dark:bg-neutral-900"
                    />
                    <input
                      value={camp.ctaHref}
                      onChange={(e) =>
                        setHeroCampaigns((prev) =>
                          prev.map((c, i) =>
                            i === idx ? { ...c, ctaHref: e.target.value } : c
                          )
                        )
                      }
                      className="h-9 rounded border border-neutral-200 px-2.5 font-mono text-xs dark:border-neutral-700 dark:bg-neutral-900"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-[11px] text-neutral-500">
                    Desktop Banner Image
                  </label>
                  <div className="flex gap-1.5">
                    <input
                      value={camp.desktopImage}
                      onChange={(e) =>
                        setHeroCampaigns((prev) =>
                          prev.map((c, i) =>
                            i === idx
                              ? { ...c, desktopImage: e.target.value }
                              : c
                          )
                        )
                      }
                      className="h-9 flex-1 rounded border border-neutral-200 px-2.5 text-xs dark:border-neutral-700 dark:bg-neutral-900"
                    />
                    <label className="inline-flex h-9 items-center px-2.5 border border-neutral-200 rounded cursor-pointer dark:border-neutral-700">
                      <Upload className="h-3.5 w-3.5" />
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f)
                            uploadBanner(f, (url) =>
                              setHeroCampaigns((prev) =>
                                prev.map((c, i) =>
                                  i === idx ? { ...c, desktopImage: url } : c
                                )
                              )
                            );
                        }}
                      />
                    </label>
                  </div>
                </div>
              </div>
            </AdminCard>
          ))}
          <button
            type="button"
            onClick={() =>
              setHeroCampaigns((prev) => [
                ...prev,
                {
                  id: `hero_${Date.now()}`,
                  eyebrow: "New Drop",
                  headline: "New Season Drop.",
                  subheadline: "Engineered heavyweight streetwear.",
                  ctaLabel: "Shop Now",
                  ctaHref: "/categories/new-arrivals",
                  desktopImage: "/images/hero-1.jpg",
                  mobileImage: "/images/hero-mobile-1.jpg",
                  alignment: "left",
                },
              ])
            }
            className="inline-flex items-center gap-1.5 rounded border border-neutral-200 px-3 py-2 text-xs font-medium hover:bg-neutral-50 dark:border-neutral-800 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Hero Slide</span>
          </button>
        </div>
      )}

      {/* TAB 2: Announcements */}
      {tab === "announcements" && (
        <AdminCard className="p-5 space-y-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
            Top Announcement Marquee Messages
          </h3>
          {announcements.map((msg, idx) => (
            <div key={idx} className="flex gap-2">
              <input
                value={msg}
                onChange={(e) =>
                  setAnnouncements((prev) =>
                    prev.map((m, i) => (i === idx ? e.target.value : m))
                  )
                }
                className="h-9 flex-1 rounded border border-neutral-200 px-3 text-xs dark:border-neutral-700 dark:bg-neutral-900"
              />
              <button
                type="button"
                onClick={() =>
                  setAnnouncements((prev) => prev.filter((_, i) => i !== idx))
                }
                className="p-2 text-neutral-400 hover:text-red-600 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={() =>
              setAnnouncements((prev) => [...prev, "NEW SEASON RELEASE — SHOP NOW"])
            }
            className="inline-flex items-center gap-1 rounded border border-neutral-200 px-3 py-1.5 text-xs font-medium dark:border-neutral-700 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Message</span>
          </button>
        </AdminCard>
      )}

      {/* TAB 3: Section Ordering & Brand Story */}
      {tab === "layout" && homepageLayout && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <AdminCard className="p-5 space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
              Homepage Sections & Visibility
            </h3>
            {[...homepageLayout.sections]
              .sort((a, b) => a.order - b.order)
              .map((sec, idx, arr) => (
                <div
                  key={sec.id}
                  className="flex items-center justify-between rounded border border-neutral-200 px-3 py-2.5 text-xs dark:border-neutral-800"
                >
                  <label className="flex items-center gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={sec.visible}
                      onChange={(e) =>
                        setHomepageLayout((prev) =>
                          prev
                            ? {
                                ...prev,
                                sections: prev.sections.map((s) =>
                                  s.id === sec.id
                                    ? { ...s, visible: e.target.checked }
                                    : s
                                ),
                              }
                            : prev
                        )
                      }
                      className="h-3.5 w-3.5 accent-neutral-950"
                    />
                    <span className="font-medium">{sec.label}</span>
                  </label>

                  <div className="flex items-center gap-1">
                    {idx > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          const sorted = [...arr];
                          const prevItem = sorted[idx - 1];
                          setHomepageLayout((prev) =>
                            prev
                              ? {
                                  ...prev,
                                  sections: prev.sections.map((s) => {
                                    if (s.id === sec.id)
                                      return { ...s, order: prevItem.order };
                                    if (s.id === prevItem.id)
                                      return { ...s, order: sec.order };
                                    return s;
                                  }),
                                }
                              : prev
                          );
                        }}
                        className="p-1 text-neutral-400 hover:text-neutral-900 cursor-pointer"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                    )}
                    {idx < arr.length - 1 && (
                      <button
                        type="button"
                        onClick={() => {
                          const sorted = [...arr];
                          const nextItem = sorted[idx + 1];
                          setHomepageLayout((prev) =>
                            prev
                              ? {
                                  ...prev,
                                  sections: prev.sections.map((s) => {
                                    if (s.id === sec.id)
                                      return { ...s, order: nextItem.order };
                                    if (s.id === nextItem.id)
                                      return { ...s, order: sec.order };
                                    return s;
                                  }),
                                }
                              : prev
                          );
                        }}
                        className="p-1 text-neutral-400 hover:text-neutral-900 cursor-pointer"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
          </AdminCard>

          <AdminCard className="p-5 space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
              Brand Story Editorial Block
            </h3>
            <div>
              <label className="mb-1 block text-[11px] text-neutral-500">
                Headline
              </label>
              <input
                value={homepageLayout.brandStory.headline}
                onChange={(e) =>
                  setHomepageLayout((prev) =>
                    prev
                      ? {
                          ...prev,
                          brandStory: {
                            ...prev.brandStory,
                            headline: e.target.value,
                          },
                        }
                      : prev
                  )
                }
                className="h-9 w-full rounded border border-neutral-200 px-3 text-xs dark:border-neutral-700 dark:bg-neutral-900"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-neutral-500">
                Primary Paragraph
              </label>
              <textarea
                rows={3}
                value={homepageLayout.brandStory.bodyPrimary}
                onChange={(e) =>
                  setHomepageLayout((prev) =>
                    prev
                      ? {
                          ...prev,
                          brandStory: {
                            ...prev.brandStory,
                            bodyPrimary: e.target.value,
                          },
                        }
                      : prev
                  )
                }
                className="w-full rounded border border-neutral-200 p-2.5 text-xs dark:border-neutral-700 dark:bg-neutral-900"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-neutral-500">
                Badge Text
              </label>
              <input
                value={homepageLayout.brandStory.badgeText}
                onChange={(e) =>
                  setHomepageLayout((prev) =>
                    prev
                      ? {
                          ...prev,
                          brandStory: {
                            ...prev.brandStory,
                            badgeText: e.target.value,
                          },
                        }
                      : prev
                  )
                }
                className="h-9 w-full rounded border border-neutral-200 px-3 text-xs dark:border-neutral-700 dark:bg-neutral-900"
              />
            </div>
          </AdminCard>
        </div>
      )}

      {/* TAB 4: Navigation & Socials */}
      {tab === "navigation" && navigation && (
        <AdminCard className="p-5 space-y-4 max-w-2xl">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
            Footer & Social Media Links
          </h3>
          <div>
            <label className="mb-1 block text-[11px] text-neutral-500">
              Studio / Shipping Location Text
            </label>
            <input
              value={navigation.locationText}
              onChange={(e) =>
                setNavigation((p) =>
                  p ? { ...p, locationText: e.target.value } : p
                )
              }
              className="h-9 w-full rounded border border-neutral-200 px-3 text-xs dark:border-neutral-700 dark:bg-neutral-900"
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-[11px] text-neutral-500">
                Instagram URL
              </label>
              <input
                value={navigation.socialLinks.instagram}
                onChange={(e) =>
                  setNavigation((p) =>
                    p
                      ? {
                          ...p,
                          socialLinks: {
                            ...p.socialLinks,
                            instagram: e.target.value,
                          },
                        }
                      : p
                  )
                }
                className="h-9 w-full rounded border border-neutral-200 px-2.5 text-xs dark:border-neutral-700 dark:bg-neutral-900"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-neutral-500">
                YouTube URL
              </label>
              <input
                value={navigation.socialLinks.youtube}
                onChange={(e) =>
                  setNavigation((p) =>
                    p
                      ? {
                          ...p,
                          socialLinks: {
                            ...p.socialLinks,
                            youtube: e.target.value,
                          },
                        }
                      : p
                  )
                }
                className="h-9 w-full rounded border border-neutral-200 px-2.5 text-xs dark:border-neutral-700 dark:bg-neutral-900"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-neutral-500">
                X (Twitter) URL
              </label>
              <input
                value={navigation.socialLinks.x}
                onChange={(e) =>
                  setNavigation((p) =>
                    p
                      ? {
                          ...p,
                          socialLinks: { ...p.socialLinks, x: e.target.value },
                        }
                      : p
                  )
                }
                className="h-9 w-full rounded border border-neutral-200 px-2.5 text-xs dark:border-neutral-700 dark:bg-neutral-900"
              />
            </div>
          </div>
        </AdminCard>
      )}

      {/* TAB 5: Pages & Policies */}
      {tab === "policies" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-1 lg:col-span-3">
            {Object.keys(infoPages).map((slug) => (
              <button
                key={slug}
                type="button"
                onClick={() => setActivePolicySlug(slug)}
                className={`w-full rounded px-3 py-2 text-left text-xs font-medium capitalize cursor-pointer ${
                  activePolicySlug === slug
                    ? "bg-neutral-950 text-white dark:bg-white dark:text-neutral-950"
                    : "hover:bg-neutral-100 dark:hover:bg-neutral-900"
                }`}
              >
                {infoPages[slug]?.title || slug}
              </button>
            ))}
          </div>

          {infoPages[activePolicySlug] && (
            <AdminCard className="p-5 space-y-4 lg:col-span-9">
              <div>
                <label className="mb-1 block text-[11px] text-neutral-500">
                  Page Title
                </label>
                <input
                  value={infoPages[activePolicySlug].title}
                  onChange={(e) =>
                    setInfoPages((prev) => ({
                      ...prev,
                      [activePolicySlug]: {
                        ...prev[activePolicySlug],
                        title: e.target.value,
                      },
                    }))
                  }
                  className="h-9 w-full rounded border border-neutral-200 px-3 text-xs font-semibold dark:border-neutral-700 dark:bg-neutral-900"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] text-neutral-500">
                  Subtitle
                </label>
                <textarea
                  rows={2}
                  value={infoPages[activePolicySlug].subtitle}
                  onChange={(e) =>
                    setInfoPages((prev) => ({
                      ...prev,
                      [activePolicySlug]: {
                        ...prev[activePolicySlug],
                        subtitle: e.target.value,
                      },
                    }))
                  }
                  className="w-full rounded border border-neutral-200 p-2.5 text-xs dark:border-neutral-700 dark:bg-neutral-900"
                />
              </div>

              {infoPages[activePolicySlug].sections.map((sec, sIdx) => (
                <div
                  key={sIdx}
                  className="space-y-2 rounded border border-neutral-200 p-3 dark:border-neutral-800"
                >
                  <input
                    value={sec.heading}
                    onChange={(e) =>
                      setInfoPages((prev) => ({
                        ...prev,
                        [activePolicySlug]: {
                          ...prev[activePolicySlug],
                          sections: prev[activePolicySlug].sections.map((s, i) =>
                            i === sIdx ? { ...s, heading: e.target.value } : s
                          ),
                        },
                      }))
                    }
                    className="h-8 w-full rounded border border-neutral-200 px-2.5 text-xs font-semibold dark:border-neutral-700 dark:bg-neutral-900"
                  />
                  <textarea
                    rows={3}
                    value={sec.body.join("\n\n")}
                    onChange={(e) =>
                      setInfoPages((prev) => ({
                        ...prev,
                        [activePolicySlug]: {
                          ...prev[activePolicySlug],
                          sections: prev[activePolicySlug].sections.map((s, i) =>
                            i === sIdx
                              ? {
                                  ...s,
                                  body: e.target.value
                                    .split("\n\n")
                                    .map((p) => p.trim())
                                    .filter(Boolean),
                                }
                              : s
                          ),
                        },
                      }))
                    }
                    className="w-full rounded border border-neutral-200 p-2.5 text-xs dark:border-neutral-700 dark:bg-neutral-900"
                  />
                </div>
              ))}
            </AdminCard>
          )}
        </div>
      )}

      {/* TAB 6: Global SEO */}
      {tab === "seo" && (
        <AdminCard className="p-5 space-y-4 max-w-2xl">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
            Global Storefront SEO Metadata
          </h3>
          <div>
            <label className="mb-1 block text-[11px] text-neutral-500">
              Default Page Title
            </label>
            <input
              value={globalSeo.title}
              onChange={(e) =>
                setGlobalSeo((p) => ({ ...p, title: e.target.value }))
              }
              className="h-9 w-full rounded border border-neutral-200 px-3 text-xs dark:border-neutral-700 dark:bg-neutral-900"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] text-neutral-500">
              Meta Description
            </label>
            <textarea
              rows={3}
              value={globalSeo.description}
              onChange={(e) =>
                setGlobalSeo((p) => ({ ...p, description: e.target.value }))
              }
              className="w-full rounded border border-neutral-200 p-2.5 text-xs dark:border-neutral-700 dark:bg-neutral-900"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] text-neutral-500">
              Social Share OG Image URL
            </label>
            <input
              value={globalSeo.ogImage}
              onChange={(e) =>
                setGlobalSeo((p) => ({ ...p, ogImage: e.target.value }))
              }
              className="h-9 w-full rounded border border-neutral-200 px-3 text-xs dark:border-neutral-700 dark:bg-neutral-900"
            />
          </div>
        </AdminCard>
      )}
    </div>
  );
}
