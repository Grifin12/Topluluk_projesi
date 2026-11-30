"use client";

import React, { useState } from "react";
import { Newspaper, Pencil, Trash2, X } from "lucide-react";
import { useDemoStore } from "@/lib/demo-store";
import { NEWS_CATEGORIES, getNewsCategoryMeta } from "@/lib/formatters";
import { adminNewsSchema } from "@/lib/schemas/forms";
import { NewsCategory, NewsPost } from "@/types/domain";
import { AdminOnlyLockCard } from "@/components/admin/AdminOnlyLockCard";
import { PhotoPickerField } from "@/components/PhotoPickerField";

interface AdminNewsSectionProps {
  isAdmin: boolean;
  onSwitchToAdmin?: () => void;
  onNotify: (msg: string) => void;
}

export function AdminNewsSection({
  isAdmin,
  onSwitchToAdmin,
  onNotify,
}: AdminNewsSectionProps) {
  const { newsPosts, addNewsPost, updateNewsPost, deleteNewsPost } =
    useDemoStore();

  const [editingPostId, setEditingPostId] = useState<string | null>(null);
  const [confirmDeletePostId, setConfirmDeletePostId] = useState<string | null>(
    null
  );

  const [newsTitle, setNewsTitle] = useState("");
  const [newsExcerpt, setNewsExcerpt] = useState("");
  const [newsContent, setNewsContent] = useState("");
  const [newsCategory, setNewsCategory] = useState<NewsCategory>("Duyuru");
  const [newsPhotos, setNewsPhotos] = useState<string[]>([]);
  const [newsErrors, setNewsErrors] = useState<Record<string, string>>({});

  if (!isAdmin) {
    return (
      <AdminOnlyLockCard
        title="Haber & Duyuru Yönetimi Yalnızca Admin Yetkisindedir"
        description="Resmi topluluk duyuruları, etkinlik çağrıları ve faaliyet raporları yalnızca Yönetim Kurulu (Admin) tarafından yayınlanıp kaldırılabilir."
        onSwitchToAdmin={onSwitchToAdmin}
      />
    );
  }

  const resetForm = () => {
    setEditingPostId(null);
    setNewsTitle("");
    setNewsExcerpt("");
    setNewsContent("");
    setNewsCategory("Duyuru");
    setNewsPhotos([]);
    setNewsErrors({});
  };

  const startEditPost = (post: NewsPost) => {
    setEditingPostId(post.id);
    setNewsTitle(post.title);
    setNewsExcerpt(post.excerpt);
    setNewsContent(post.content ?? "");
    setNewsCategory(post.category);
    setNewsPhotos(post.photos ?? []);
    setNewsErrors({});
  };

  const handleSaveNews = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = adminNewsSchema.safeParse({
      title: newsTitle,
      excerpt: newsExcerpt,
      content: newsContent,
      category: newsCategory,
      photos: newsPhotos,
    });
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "form");
        if (!next[key]) next[key] = issue.message;
      }
      setNewsErrors(next);
      return;
    }

    setNewsErrors({});
    if (editingPostId) {
      const res = updateNewsPost(editingPostId, parsed.data);
      if (!res.ok) {
        setNewsErrors({ form: res.error ?? "Haber güncellenemedi." });
        return;
      }
      resetForm();
      onNotify("Haber / duyuru güncellendi (/haberler sayfasında yayında).");
      return;
    }

    const res = addNewsPost(parsed.data);
    if (!res.ok) {
      setNewsErrors({ form: res.error ?? "Haber eklenemedi." });
      return;
    }
    resetForm();
    onNotify("Yeni duyuru yayınlandı (/haberler ve anasayfada görünür).");
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <form
        onSubmit={handleSaveNews}
        noValidate
        className="lg:col-span-5 rounded-xl border border-[#DDE3EE] bg-white p-6 shadow-sm space-y-3 h-fit"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Newspaper className="h-5 w-5 text-[#242464]" aria-hidden="true" />
            <h2 className="font-display text-lg font-bold text-[#141829]">
              {editingPostId
                ? "Haberi / Duyuruyu Düzenle"
                : "Yeni Haber / Duyuru Ekle"}
            </h2>
          </div>
          {editingPostId && (
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex items-center gap-1 rounded border border-[#DDE3EE] px-2 py-1 text-xs font-medium text-[#475569] hover:bg-[#F5F7FA]"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              <span>İptal</span>
            </button>
          )}
        </div>

        <div>
          <label
            htmlFor="adm-news-title"
            className="block text-xs font-medium text-[#334155] mb-1"
          >
            Duyuru Başlığı *
          </label>
          <input
            id="adm-news-title"
            type="text"
            maxLength={140}
            value={newsTitle}
            onChange={(e) => setNewsTitle(e.target.value)}
            placeholder="Duyuru başlığı..."
            aria-invalid={Boolean(newsErrors.title)}
            aria-describedby={
              newsErrors.title ? "adm-news-title-err" : undefined
            }
            className={`w-full rounded-lg border px-3 py-2 text-sm ${
              newsErrors.title ? "border-rose-500" : "border-slate-300"
            }`}
          />
          {newsErrors.title && (
            <p
              id="adm-news-title-err"
              role="alert"
              className="mt-1 text-xs text-rose-600"
            >
              {newsErrors.title}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="adm-news-category"
            className="block text-xs font-medium text-[#334155] mb-1"
          >
            Kategori
          </label>
          <select
            id="adm-news-category"
            value={newsCategory}
            onChange={(e) => setNewsCategory(e.target.value as NewsCategory)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
          >
            {NEWS_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="adm-news-excerpt"
            className="block text-xs font-medium text-[#334155] mb-1"
          >
            Kısa Özet *
          </label>
          <textarea
            id="adm-news-excerpt"
            rows={3}
            maxLength={500}
            value={newsExcerpt}
            onChange={(e) => setNewsExcerpt(e.target.value)}
            placeholder="Liste ve anasayfa kartında görünecek kısa özet..."
            aria-invalid={Boolean(newsErrors.excerpt)}
            aria-describedby={
              newsErrors.excerpt ? "adm-news-excerpt-err" : undefined
            }
            className={`w-full rounded-lg border px-3 py-2 text-sm ${
              newsErrors.excerpt ? "border-rose-500" : "border-slate-300"
            }`}
          />
          {newsErrors.excerpt && (
            <p
              id="adm-news-excerpt-err"
              role="alert"
              className="mt-1 text-xs text-rose-600"
            >
              {newsErrors.excerpt}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="adm-news-content"
            className="block text-xs font-medium text-[#334155] mb-1"
          >
            Tam Haber Metni (Detay Sayfası — Opsiyonel)
          </label>
          <textarea
            id="adm-news-content"
            rows={5}
            maxLength={4000}
            value={newsContent}
            onChange={(e) => setNewsContent(e.target.value)}
            placeholder="Haber detay sayfasında görünecek tam içerik (en az 20 karakter veya boş bırakılabilir)..."
            aria-invalid={Boolean(newsErrors.content)}
            aria-describedby={
              newsErrors.content ? "adm-news-content-err" : undefined
            }
            className={`w-full rounded-lg border px-3 py-2 text-sm ${
              newsErrors.content ? "border-rose-500" : "border-slate-300"
            }`}
          />
          {newsErrors.content && (
            <p
              id="adm-news-content-err"
              role="alert"
              className="mt-1 text-xs text-rose-600"
            >
              {newsErrors.content}
            </p>
          )}
        </div>

        <div>
          <PhotoPickerField
            photos={newsPhotos}
            onChange={setNewsPhotos}
            label="Haber Fotoğraf Kolajı (Opsiyonel)"
            helperText="Birden fazla fotoğraf seçerseniz haber kartında otomatik kolaj olarak gösterilir."
          />
          {newsErrors.photos && (
            <p role="alert" className="mt-1 text-xs text-rose-600">
              {newsErrors.photos}
            </p>
          )}
        </div>

        {newsErrors.form && (
          <p role="alert" className="text-xs text-rose-600">
            {newsErrors.form}
          </p>
        )}

        <div className="flex flex-wrap gap-2">
          <button
            type="submit"
            className="rounded-lg bg-[#242464] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1A1A4E]"
          >
            {editingPostId ? "Değişiklikleri Kaydet" : "Duyuruyu Yayınla"}
          </button>
          {editingPostId && (
            <button
              type="button"
              onClick={resetForm}
              className="rounded-lg border border-[#DDE3EE] bg-white px-4 py-2 text-sm font-medium text-[#141829] hover:bg-[#F5F7FA]"
            >
              Vazgeç
            </button>
          )}
        </div>
      </form>

      <div className="lg:col-span-7 rounded-xl border border-[#DDE3EE] bg-white p-6 shadow-sm space-y-3 h-fit">
        <h2 className="font-display text-lg font-bold text-[#141829]">
          Yayındaki Duyurular ({newsPosts.length})
        </h2>
        <div className="divide-y divide-[#DDE3EE]/60">
          {newsPosts.map((post) => (
            <div
              key={post.id}
              className="py-3 flex flex-wrap items-center justify-between gap-3"
            >
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-[#141829] truncate">
                  {post.title}
                </p>
                <p className="text-xs text-[#475569]">
                  <span
                    className={`inline-block rounded border px-1.5 py-0.5 text-[10px] font-semibold mr-1.5 ${
                      getNewsCategoryMeta(post.category).badgeClass
                    }`}
                  >
                    {post.category}
                  </span>
                  {post.publishedAt}
                  {post.photos && post.photos.length > 0
                    ? ` · ${post.photos.length} fotoğraf`
                    : ""}
                  {post.content ? " · Tam metin mevcut" : ""}
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => startEditPost(post)}
                  className="inline-flex items-center gap-1 rounded border border-[#DDE3EE] bg-white px-2.5 py-1 text-xs font-semibold text-[#141829] hover:bg-[#F5F7FA]"
                >
                  <Pencil
                    className="h-3.5 w-3.5 text-[#242464]"
                    aria-hidden="true"
                  />
                  <span>Düzenle</span>
                </button>

                {confirmDeletePostId === post.id ? (
                  <div className="inline-flex items-center gap-1 rounded border border-rose-300 bg-rose-50 px-2 py-1">
                    <span className="text-[11px] font-semibold text-rose-900">
                      Silinsin mi?
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        if (editingPostId === post.id) resetForm();
                        const res = deleteNewsPost(post.id);
                        setConfirmDeletePostId(null);
                        if (res.ok) {
                          onNotify("Duyuru kaldırıldı.");
                        } else {
                          onNotify(res.error ?? "Duyuru kaldırılamadı.");
                        }
                      }}
                      className="rounded bg-rose-700 px-2 py-0.5 text-[11px] font-semibold text-white hover:bg-rose-800"
                    >
                      Evet, Sil
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeletePostId(null)}
                      className="rounded border border-slate-300 bg-white px-2 py-0.5 text-[11px] font-medium text-[#141829] hover:bg-slate-50"
                    >
                      İptal
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeletePostId(post.id)}
                    className="inline-flex items-center gap-1 rounded border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Sil</span>
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
