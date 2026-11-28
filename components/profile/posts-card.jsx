"use client";

import { useMemo, useState } from "react";
import {
  Globe,
  MessageCircle,
  Pencil,
  Repeat2,
  Send,
  ShieldCheck,
  ThumbsUp,
  Trash2,
} from "lucide-react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ConfirmDeleteDialog } from "@/components/profile/confirm-delete-dialog";
import { PdfUpload } from "@/components/profile/pdf-upload";
import { ArticleCard, DocumentCarousel } from "@/components/profile/post-attachments";
import { EntryActions, SectionCard } from "@/components/profile/section-card";
import { formatPostAge, todayInput } from "@/lib/dates";
import { attachPdf, detachPdf } from "@/lib/document-file";
import { generatePlaceholderDocument } from "@/lib/generate-placeholder-text";
import { initials } from "@/lib/initials";
import { normalizeUrl } from "@/lib/url";
import { cn } from "@/lib/utils";

const MAX_PAGES = 30;
const DEFAULT_PAGES = 3;

function emptyDraft() {
  return { text: "", date: todayInput(), likes: 0, comments: 0, reposts: 0, attachment: null };
}

// Newest first; posts made the same day keep the most recently added on top.
function sortPosts(posts) {
  return [...posts].sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
}

function attachmentValid(attachment) {
  if (!attachment) return true;
  if (attachment.type === "document") return attachment.title.trim() !== "";
  return normalizeUrl(attachment.url) !== null;
}

function cleanAttachment(attachment) {
  if (!attachment) return null;
  if (attachment.type === "document") return { ...attachment, title: attachment.title.trim() };
  return { type: "article", url: normalizeUrl(attachment.url), title: attachment.title.trim() };
}

function newAttachment(type) {
  if (type === "document") {
    return { type, title: "", ...generatePlaceholderDocument(), pageCount: DEFAULT_PAGES };
  }
  if (type === "article") return { type, url: "", title: "" };
  return null;
}

function count(value) {
  return value > 0 ? value.toLocaleString("en-US") : "";
}

function Reactions({ post }) {
  const items = [
    { Icon: ThumbsUp, value: post.likes, label: "likes" },
    { Icon: MessageCircle, value: post.comments, label: "comments" },
    { Icon: Repeat2, value: post.reposts, label: "reposts" },
  ];
  return (
    <div className="mt-3 flex items-center justify-between pt-1 text-muted-foreground">
      <div className="flex items-center gap-6">
        {items.map(({ Icon, value, label }) => (
          <span
            key={label}
            className="flex items-center gap-1.5 text-base font-semibold"
            aria-label={`${value} ${label}`}
          >
            <Icon className="size-6" strokeWidth={1.5} aria-hidden="true" />
            {count(value)}
          </span>
        ))}
      </div>
      <Send className="size-6" strokeWidth={1.5} aria-hidden="true" />
    </div>
  );
}

function PostView({ post, author, actions }) {
  const name = author.name || "Your name";
  return (
    <article className="relative break-inside-avoid py-4">
      <header className="flex items-center gap-3">
        <Avatar className="size-12">
          <AvatarImage src={author.avatar || undefined} alt="" />
          <AvatarFallback>{initials(name)}</AvatarFallback>
        </Avatar>
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 text-base font-semibold leading-snug text-foreground">
            <span className="truncate">{name}</span>
            {author.verified && (
              <ShieldCheck
                className="size-5 shrink-0 text-muted-foreground"
                strokeWidth={1.75}
                aria-label="Verified"
              />
            )}
          </p>
          <p className="flex items-center gap-1.5 text-base leading-snug text-muted-foreground">
            {formatPostAge(post.date)}
            <span aria-hidden="true">·</span>
            <Globe className="size-4" aria-label="Visible to anyone" />
          </p>
        </div>
      </header>
      {post.text && (
        <p className="mt-3 whitespace-pre-line break-words text-base text-foreground">{post.text}</p>
      )}
      {post.attachment?.type === "document" && <DocumentCarousel doc={post.attachment} />}
      {post.attachment?.type === "article" && <ArticleCard article={post.attachment} />}
      <Reactions post={post} />
      {actions}
    </article>
  );
}

function NumberField({ id, label, value, onChange, min = 0, max }) {
  return (
    <div className="grid gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        type="number"
        inputMode="numeric"
        min={min}
        max={max}
        value={value}
        onChange={(e) => {
          const next = Math.floor(Number(e.target.value)) || 0;
          onChange(Math.min(max ?? Infinity, Math.max(min, next)));
        }}
      />
    </div>
  );
}

const ATTACHMENT_TYPES = [
  { type: null, label: "None" },
  { type: "document", label: "Document" },
  { type: "article", label: "Article" },
];

// `author` is the profile's own { name, avatar, verified }; posts are always
// shown as made by the profile owner.
export function PostsCard({ posts, author, onChange }) {
  const [editingId, setEditingId] = useState(null); // null closed, "new", or post id
  const [draft, setDraft] = useState(emptyDraft);
  const [deleteId, setDeleteId] = useState(null);
  const [editMode, setEditMode] = useState(false);

  const ordered = useMemo(() => sortPosts(posts), [posts]);
  const attachment = draft.attachment;
  const hasContent = draft.text.trim() !== "" || attachment !== null;
  const canSave = hasContent && attachmentValid(attachment) && draft.date !== "";

  const openAdd = () => {
    setDraft(emptyDraft());
    setEditingId("new");
  };

  const openEdit = (post) => {
    setDraft({ ...emptyDraft(), ...post });
    setEditingId(post.id);
  };

  const close = () => setEditingId(null);

  const handleSave = () => {
    if (!canSave) return;
    const saved = { ...draft, text: draft.text.trim(), attachment: cleanAttachment(draft.attachment) };
    if (editingId === "new") {
      onChange(sortPosts([...posts, { ...saved, id: `post-${Date.now()}` }]));
    } else {
      onChange(sortPosts(posts.map((post) => (post.id === editingId ? { ...saved, id: editingId } : post))));
    }
    close();
  };

  const setAttachmentType = (type) => {
    if ((attachment?.type ?? null) === type) return;
    setDraft((d) => ({ ...d, attachment: newAttachment(type) }));
  };

  const setAttachment = (patch) => setDraft((d) => ({ ...d, attachment: { ...d.attachment, ...patch } }));

  return (
    <SectionCard
      title="Posts"
      count={posts.length}
      onAdd={openAdd}
      addLabel="Create a post"
      onEdit={posts.length ? () => setEditMode((m) => !m) : undefined}
      editLabel="Edit posts"
      editing={editMode}
      className="print:hidden"
    >
      {posts.length === 0 && <p className="py-4 text-sm text-muted-foreground">No posts yet.</p>}
      <div className="flex flex-col divide-y divide-border">
        {ordered.map((post) => (
          <PostView
            key={post.id}
            post={post}
            author={author}
            actions={
              editMode && (
                <EntryActions>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => openEdit(post)}
                    aria-label="Edit post"
                  >
                    <Pencil className="size-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setDeleteId(post.id)}
                    aria-label="Delete post"
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </EntryActions>
              )
            }
          />
        ))}
      </div>

      <Dialog open={editingId !== null} onOpenChange={(open) => !open && close()}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editingId === "new" ? "Create a post" : "Edit post"}</DialogTitle>
          </DialogHeader>
          <div className="flex max-h-[60vh] flex-col gap-4 overflow-y-auto pr-1">
            <div className="grid gap-1.5">
              <Label htmlFor="post-text">What do you want to talk about?</Label>
              <Textarea
                id="post-text"
                rows={5}
                value={draft.text}
                onChange={(e) => setDraft({ ...draft, text: e.target.value })}
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="post-date">Posted on</Label>
              <Input
                id="post-date"
                type="date"
                value={draft.date}
                onChange={(e) => setDraft({ ...draft, date: e.target.value })}
              />
            </div>

            <div className="grid gap-1.5">
              <Label id="post-attachment-label">Attachment</Label>
              <div role="group" aria-labelledby="post-attachment-label" className="flex gap-2">
                {ATTACHMENT_TYPES.map(({ type, label }) => {
                  const selected = (attachment?.type ?? null) === type;
                  return (
                    <Button
                      key={label}
                      type="button"
                      variant={selected ? "default" : "outline"}
                      aria-pressed={selected}
                      onClick={() => setAttachmentType(type)}
                      className={cn("flex-1", !selected && "text-foreground")}
                    >
                      {label}
                    </Button>
                  );
                })}
              </div>
            </div>

            {attachment?.type === "document" && (
              <>
                <PdfUpload
                  fileName={attachment.fileName}
                  onUploaded={(upload) => setDraft((d) => ({ ...d, attachment: attachPdf(d.attachment, upload) }))}
                  onRemove={() => setDraft((d) => ({ ...d, attachment: detachPdf(d.attachment, DEFAULT_PAGES) }))}
                />
                <div className={cn("grid gap-3", !attachment.fileId && "grid-cols-[1fr_6rem]")}>
                  <div className="grid gap-1.5">
                    <Label htmlFor="post-doc-title">Document name*</Label>
                    <Input
                      id="post-doc-title"
                      value={attachment.title}
                      onChange={(e) => setAttachment({ title: e.target.value })}
                      placeholder="e.g. Annual report 2026"
                    />
                  </div>
                  {!attachment.fileId && (
                    <NumberField
                      id="post-doc-pages"
                      label="Pages"
                      min={1}
                      max={MAX_PAGES}
                      value={attachment.pageCount}
                      onChange={(pageCount) => setAttachment({ pageCount })}
                    />
                  )}
                </div>
              </>
            )}

            {attachment?.type === "article" && (
              <>
                <div className="grid gap-1.5">
                  <Label htmlFor="post-article-url">Article link*</Label>
                  <Input
                    id="post-article-url"
                    inputMode="url"
                    value={attachment.url}
                    onChange={(e) => setAttachment({ url: e.target.value })}
                    placeholder="example.com/article"
                    aria-invalid={attachment.url.trim() && !normalizeUrl(attachment.url) ? true : undefined}
                  />
                </div>
                <div className="grid gap-1.5">
                  <Label htmlFor="post-article-title">Title</Label>
                  <Input
                    id="post-article-title"
                    value={attachment.title}
                    onChange={(e) => setAttachment({ title: e.target.value })}
                  />
                </div>
              </>
            )}

            <div className="grid grid-cols-3 gap-3">
              <NumberField
                id="post-likes"
                label="Likes"
                value={draft.likes}
                onChange={(likes) => setDraft((d) => ({ ...d, likes }))}
              />
              <NumberField
                id="post-comments"
                label="Comments"
                value={draft.comments}
                onChange={(comments) => setDraft((d) => ({ ...d, comments }))}
              />
              <NumberField
                id="post-reposts"
                label="Reposts"
                value={draft.reposts}
                onChange={(reposts) => setDraft((d) => ({ ...d, reposts }))}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={close}>
              Cancel
            </Button>
            <Button onClick={handleSave} disabled={!canSave}>
              Post
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDeleteDialog
        open={deleteId !== null}
        onOpenChange={(open) => !open && setDeleteId(null)}
        title="Delete this post?"
        description="This will permanently remove the post from your profile."
        onConfirm={() => onChange(posts.filter((post) => post.id !== deleteId))}
      />
    </SectionCard>
  );
}
