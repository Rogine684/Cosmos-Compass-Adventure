import { useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { BrandLogo } from "@/components/brand-logo";
import { initials } from "@/lib/format";
import { cn } from "@/lib/utils";
import { compressImage } from "@/lib/image-compress";
import { Link } from "react-router";
import {
  ArrowRight,
  CheckCheck,
  Clock3,
  ImagePlus,
  Loader2,
  MessageSquare,
  Send,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";

const MAX_LENGTH = 2000;
const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
const MAX_PHOTOS = 5;

type PendingPhoto = { storageId: string; preview: string; name: string };

const QUICK_TOPICS = [
  "I have a question about my booking",
  "I need help with an online payment",
  "Can we change the pickup point?",
];

type ChatRow = {
  _id: string;
  senderType: "guest" | "admin";
  text: string;
  imageUrl?: string;
  imageUrls?: string[];
  status: "sent" | "delivered" | "read";
  createdAt: number;
};

function formatTime(value: number) {
  return new Date(value).toLocaleTimeString("en-PH", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatDay(value: number) {
  const date = new Date(value);
  const isToday = date.toDateString() === new Date().toDateString();
  return isToday
    ? "Today"
    : date.toLocaleDateString("en-PH", {
        weekday: "short",
        month: "short",
        day: "numeric",
      });
}

/**
 * Floating Customer Support chat for the public site. Messages are stored in
 * Convex, so the guest keeps one thread with the team across visits, and every
 * reply lands in the admin portal inbox at /admin/chat.
 */
export default function FloatingCustomerChat() {
  const { user, isAuthenticated } = useAuth();
  const messages = useQuery(api.chat.listMine);
  const unread = useQuery(api.chat.unreadForGuest);
  const sendMessage = useMutation(api.chat.send);
  const markRead = useMutation(api.chat.markAdminMessagesRead);
  const generateUploadUrl = useMutation(api.uploads.generateGuestUploadUrl);

  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pendingPhotos, setPendingPhotos] = useState<PendingPhoto[]>([]);
  const [uploadingPhotos, setUploadingPhotos] = useState(false);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const rows = useMemo(() => (messages ?? []) as ChatRow[], [messages]);
  const unreadCount = unread ?? 0;
  const hasAgentReply = rows.some((row) => row.senderType === "admin");

  useEffect(() => {
    if (!open || !isAuthenticated || unreadCount === 0) return;
    void markRead();
  }, [open, isAuthenticated, unreadCount, markRead]);

  useEffect(() => {
    if (!open) return;
    const node = scrollRef.current;
    if (!node) return;
    node.scrollTo({ top: node.scrollHeight, behavior: "smooth" });
  }, [open, rows.length, sending]);

  async function addPhotos(files: FileList | null) {
    if (!files || files.length === 0) return;

    const room = MAX_PHOTOS - pendingPhotos.length;
    if (room <= 0) {
      setError(`You can attach up to ${MAX_PHOTOS} photos per message.`);
      return;
    }

    const chosen = Array.from(files).slice(0, room);
    if (files.length > room) {
      setError(`Only ${MAX_PHOTOS} photos can go in one message.`);
    }

    const valid: File[] = [];
    for (const file of chosen) {
      if (!file.type.startsWith("image/")) {
        setError("Photos only, please.");
        continue;
      }
      if (file.size > MAX_PHOTO_BYTES) {
        setError(`${file.name} is larger than 5 MB.`);
        continue;
      }
      valid.push(file);
    }
    if (valid.length === 0) {
      if (fileRef.current) fileRef.current.value = "";
      return;
    }

    setUploadingPhotos(true);
    try {
      const uploaded: PendingPhoto[] = [];
      for (const file of valid) {
        const upload = await compressImage(file, { maxSize: 1280 });
        const uploadUrl = await generateUploadUrl({});
        const response = await fetch(uploadUrl, {
          method: "POST",
          headers: { "Content-Type": upload.type },
          body: upload,
        });
        if (!response.ok) throw new Error("The photo upload failed.");
        const { storageId } = (await response.json()) as { storageId: string };
        uploaded.push({
          storageId,
          preview: URL.createObjectURL(file),
          name: file.name,
        });
      }
      setPendingPhotos((prev) => [...prev, ...uploaded]);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not attach that photo.",
      );
    } finally {
      setUploadingPhotos(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  function removePhoto(storageId: string) {
    setPendingPhotos((prev) => {
      const target = prev.find((photo) => photo.storageId === storageId);
      if (target) URL.revokeObjectURL(target.preview);
      return prev.filter((photo) => photo.storageId !== storageId);
    });
  }

  async function handleSend() {
    const text = draft.trim();
    if ((!text && pendingPhotos.length === 0) || sending) return;
    if (text.length > MAX_LENGTH) {
      setError(`Please keep your message under ${MAX_LENGTH} characters.`);
      return;
    }
    setError(null);
    setSending(true);
    try {
      await sendMessage({
        text,
        imageStorageIds: pendingPhotos.map((photo) => photo.storageId) as never,
      });
      for (const photo of pendingPhotos) URL.revokeObjectURL(photo.preview);
      setPendingPhotos([]);
      setDraft("");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not send your message — check your connection.",
      );
    } finally {
      setSending(false);
    }
  }

  return (
    <>
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label={
            unreadCount > 0
              ? `Open customer support chat, ${unreadCount} unread`
              : "Open customer support chat"
          }
          className="group relative grid size-12 cursor-pointer place-items-center rounded-full border-2 border-white/50 bg-white text-primary shadow-[0_10px_30px_-8px_rgba(8,36,61,0.45)] transition-transform duration-200 hover:scale-[1.04] active:scale-[0.97] sm:size-14"
        >
          <MessageSquare className="size-5 sm:size-6" />
          {unreadCount > 0 ? (
            <span className="absolute -top-1 -right-1 grid min-w-5 place-items-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          ) : (
            <span className="absolute -top-0.5 -right-0.5 size-3 rounded-full border-2 border-white bg-emerald-500" />
          )}
          <span className="pointer-events-none absolute right-full mr-2 hidden whitespace-nowrap rounded-full bg-[#08243d] px-3 py-1.5 text-[11px] font-medium text-white opacity-0 transition-opacity group-hover:opacity-100 sm:block">
            Chat with support
          </span>
        </button>
      )}

      {open && (
        <div
          role="dialog"
          aria-modal="false"
          aria-label="Customer support chat"
          className="flex w-[min(94vw,380px)] max-h-[min(80dvh,560px)] flex-col overflow-hidden rounded-2xl border border-border/70 bg-card shadow-[0_24px_60px_-20px_rgba(8,36,61,0.45)]"
        >
          {/* Header */}
          <div className="flex items-start gap-2.5 border-b border-border/70 bg-[#08243d] px-4 py-3 text-white">
            <span className="grid size-9 shrink-0 place-items-center overflow-hidden rounded-full bg-white">
              <BrandLogo className="size-7" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13.5px] font-semibold tracking-tight">
                CCA Chat Support
              </p>
              <p className="flex items-center gap-1.5 text-[11px] text-white/70">
                <span className="size-1.5 rounded-full bg-emerald-400" />
                {hasAgentReply
                  ? "Team online · usually replies within a few hours"
                  : "Our agent will be with you soon"}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close chat"
              className="grid size-7 shrink-0 place-items-center rounded-full text-white/70 transition-colors hover:bg-white/10 hover:text-white"
            >
              <X className="size-4" />
            </button>
          </div>

          {/* Thread */}
          <div
            ref={scrollRef}
            role="log"
            aria-live="polite"
            aria-label="Support conversation"
            className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto overscroll-contain bg-[radial-gradient(circle_at_top,_rgba(14,165,233,0.07),transparent_60%)] px-3.5 py-4"
          >
            <div className="flex items-end gap-2">
              <div className="grid size-7 shrink-0 place-items-center overflow-hidden rounded-full bg-white ring-1 ring-border/70">
                <BrandLogo className="size-5" />
              </div>
              <div className="max-w-[86%] rounded-2xl rounded-bl-md border border-border/70 bg-card px-3.5 py-2.5 shadow-sm">
                <p className="flex items-center gap-1.5 text-[9.5px] font-semibold tracking-[0.1em] text-primary uppercase">
                  <Sparkles className="size-3" />
                  CCA Chat Support
                </p>
                <p className="mt-1.5 text-[13px] leading-6 font-medium">
                  Welcome{user?.name ? `, ${user.name.split(" ")[0]}` : ""}!
                </p>
                <p className="mt-1 text-[13px] leading-6 text-muted-foreground">
                  Our agent will be with you soon. Send your message here and the
                  team replies in this same thread — bookings, payments, pickup
                  changes, anything at all.
                </p>
                <p className="mt-1.5 text-[9.5px] text-muted-foreground">
                  Automated greeting
                </p>
              </div>
            </div>

            {isAuthenticated && messages === undefined && (
              <div className="flex justify-center py-3">
                <Loader2 className="size-4 animate-spin text-muted-foreground" />
              </div>
            )}

            {isAuthenticated &&
              rows.map((row, index) => {
                const isGuest = row.senderType === "guest";
                const previous = rows[index - 1];
                const showDay =
                  !previous ||
                  new Date(previous.createdAt).toDateString() !==
                    new Date(row.createdAt).toDateString();

                return (
                  <div key={row._id} className="flex flex-col gap-3">
                    {showDay && (
                      <div className="flex items-center gap-3 py-0.5">
                        <span className="h-px flex-1 bg-border/60" />
                        <span className="text-[9.5px] font-medium tracking-[0.1em] text-muted-foreground uppercase">
                          {formatDay(row.createdAt)}
                        </span>
                        <span className="h-px flex-1 bg-border/60" />
                      </div>
                    )}
                    <div
                      className={cn(
                        "flex items-end gap-2",
                        isGuest ? "justify-end" : "justify-start",
                      )}
                    >
                      {!isGuest && (
                        <div className="grid size-7 shrink-0 place-items-center overflow-hidden rounded-full bg-white ring-1 ring-border/70">
                          <BrandLogo className="size-5" />
                        </div>
                      )}
                      <div
                        className={cn(
                          "max-w-[80%] rounded-2xl px-3.5 py-2.5 text-[12.5px] leading-6 shadow-sm",
                          isGuest
                            ? "rounded-br-md bg-primary text-primary-foreground"
                            : "rounded-bl-md border border-border/70 bg-card text-foreground",
                        )}
                      >
                        {!isGuest && (
                          <p className="text-[9.5px] font-semibold tracking-[0.1em] text-primary uppercase">
                            Cosmos Compass Adventure Philippines
                          </p>
                        )}
                        {row.text && (
                          <p
                            className={cn(
                              "break-words whitespace-pre-wrap",
                              !isGuest && "mt-1",
                            )}
                          >
                            {row.text}
                          </p>
                        )}
                        {(row.imageUrls?.length || row.imageUrl) && (
                          <div className="mt-1 grid grid-cols-2 gap-1">
                            {(row.imageUrls ??
                              (row.imageUrl ? [row.imageUrl] : [])).map((url) => (
                              <a
                                key={url}
                                href={url}
                                target="_blank"
                                rel="noreferrer"
                                className="block"
                              >
                                <img
                                  src={url}
                                  alt="Attached photo"
                                  className="max-h-44 w-full rounded-lg object-cover"
                                />
                              </a>
                            ))}
                          </div>
                        )}
                        <p
                          className={cn(
                            "mt-1 flex items-center gap-1 text-[9.5px]",
                            isGuest
                              ? "justify-end text-primary-foreground/70"
                              : "text-muted-foreground",
                          )}
                        >
                          {formatTime(row.createdAt)}
                          {isGuest && (
                            <span className="flex items-center gap-0.5">
                              <CheckCheck className="size-3" />
                              {row.status === "read"
                                ? "Read"
                                : row.status === "delivered"
                                  ? "Delivered"
                                  : "Sent"}
                            </span>
                          )}
                        </p>
                      </div>
                      {isGuest && (
                        <div className="grid size-7 shrink-0 place-items-center rounded-full bg-muted text-[9.5px] font-semibold text-muted-foreground overflow-hidden">
                        {user?.image && (
                          <img
                            alt={user.name || `${user.email} avatar`}
                            className="size-full object-cover"
                            src={user.image}
                          />
                        )}
                        {!user?.image && (
                          <span className="size-full flex items-center justify-center">
                            {initials(user?.name, user?.email)}
                          </span>
                        )}
                      </div>
                      )}
                    </div>
                  </div>
                );
              })}

            {isAuthenticated && rows.length === 0 && (
              <div className="mt-1 flex flex-wrap gap-1.5 pl-9">
                {QUICK_TOPICS.map((topic) => (
                  <button
                    key={topic}
                    type="button"
                    onClick={() => setDraft(topic)}
                    className="rounded-full border border-border/70 bg-card px-2.5 py-1.5 text-[11px] font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:text-primary"
                  >
                    {topic}
                  </button>
                ))}
              </div>
            )}

            {isAuthenticated && rows.length > 0 && !hasAgentReply && (
              <p className="flex items-center gap-1.5 pl-9 text-[10.5px] text-muted-foreground">
                <Clock3 className="size-3" />
                Delivered to the team — our agent will be with you soon.
              </p>
            )}

            {sending && (
              <p className="flex items-center justify-end gap-1.5 pr-9 text-[10.5px] text-muted-foreground">
                <Loader2 className="size-3 animate-spin" />
                Sending…
              </p>
            )}
          </div>

          {/* Composer */}
          <div className="border-t border-border/70 bg-card px-3.5 py-3">
            {!isAuthenticated ? (
              <div className="space-y-2.5">
                <p className="flex items-start gap-1.5 text-[11.5px] leading-5 text-muted-foreground">
                  <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-primary" />
                  Sign in so the team can match your message to your bookings and
                  keep the reply in your profile.
                </p>
                <Button asChild className="h-10 w-full gap-2 rounded-xl text-[12.5px]">
                  <Link to="/auth" onClick={() => setOpen(false)}>
                    Sign in to chat
                    <ArrowRight className="size-3.5" />
                  </Link>
                </Button>
              </div>
            ) : (
              <>
                {error && (
                  <p role="alert" className="mb-2 text-[11px] text-destructive">
                    {error}
                  </p>
                )}
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={(event) => void addPhotos(event.target.files)}
                />
                {pendingPhotos.length > 0 && (
                  <div className="mb-2 flex flex-wrap gap-1.5">
                    {pendingPhotos.map((photo) => (
                      <div key={photo.storageId} className="relative">
                        <img
                          src={photo.preview}
                          alt={photo.name}
                          className="size-14 rounded-lg border border-border/70 object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => removePhoto(photo.storageId)}
                          aria-label={`Remove ${photo.name}`}
                          className="absolute -top-1.5 -right-1.5 grid size-5 place-items-center rounded-full bg-rose-500 text-white shadow-sm"
                        >
                          <X className="size-2.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
                <div className="flex items-end gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    aria-label="Attach photos"
                    title="Attach photos"
                    disabled={
                      sending ||
                      uploadingPhotos ||
                      pendingPhotos.length >= MAX_PHOTOS
                    }
                    onClick={() => fileRef.current?.click()}
                    className="h-11 w-11 shrink-0 rounded-xl"
                  >
                    {uploadingPhotos ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <ImagePlus className="size-4" />
                    )}
                  </Button>
                  <Textarea
                    value={draft}
                    onChange={(event) => setDraft(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" && !event.shiftKey) {
                        event.preventDefault();
                        void handleSend();
                      }
                    }}
                    rows={2}
                    maxLength={MAX_LENGTH}
                    placeholder="Write a message to the team…"
                    aria-label="Message"
                    className="min-h-[44px] resize-none text-[12.5px]"
                  />
                  <Button
                    type="button"
                    className="h-11 shrink-0 rounded-xl px-3"
                    aria-label="Send message"
                    disabled={
                      (!draft.trim() && pendingPhotos.length === 0) ||
                      sending ||
                      uploadingPhotos
                    }
                    onClick={() => void handleSend()}
                  >
                    {sending ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <Send className="size-4" />
                    )}
                  </Button>
                </div>
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[10px] text-muted-foreground">
                  <Link
                    to="/profile/chat"
                    onClick={() => setOpen(false)}
                    className="font-medium text-primary hover:underline"
                  >
                    Open full conversation
                  </Link>
                  <span
                    className={cn(
                      draft.length > MAX_LENGTH - 200 && "text-amber-600",
                    )}
                  >
                    {draft.length}/{MAX_LENGTH}
                  </span>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
