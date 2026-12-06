import { useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { BrandLogo } from "@/components/brand-logo";
import { initials } from "@/lib/format";
import { cn } from "@/lib/utils";
import { compressImage } from "@/lib/image-compress";
import {
  CheckCheck,
  Clock3,
  ImagePlus,
  Loader2,
  Send,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";

const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
const MAX_PHOTOS = 5;

type PendingPhoto = { storageId: string; preview: string; name: string };

type ChatRow = {
  _id: string;
  senderType: "guest" | "admin";
  text: string;
  imageUrl?: string;
  imageUrls?: string[];
  status: "sent" | "delivered" | "read";
  createdAt: number;
};

const MAX_LENGTH = 2000;

const SUGGESTIONS = [
  "I have a question about my booking",
  "I need help with a payment",
  "Can we change the pickup point?",
];

function formatTime(value: number) {
  return new Date(value).toLocaleTimeString("en-PH", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatDay(value: number) {
  const date = new Date(value);
  const today = new Date();
  const isToday = date.toDateString() === today.toDateString();
  return isToday
    ? "Today"
    : date.toLocaleDateString("en-PH", {
        weekday: "short",
        month: "short",
        day: "numeric",
      });
}

export default function ChatSupport() {
  const { user } = useAuth();
  const messages = useQuery(api.chat.listMine);
  const sendMessage = useMutation(api.chat.send);
  const markRead = useMutation(api.chat.markAdminMessagesRead);
  const generateUploadUrl = useMutation(api.uploads.generateGuestUploadUrl);
  const [pendingPhotos, setPendingPhotos] = useState<PendingPhoto[]>([]);
  const [uploadingPhotos, setUploadingPhotos] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const rows = useMemo(() => (messages ?? []) as ChatRow[], [messages]);
  const unreadFromTeam = rows.filter(
    (row) => row.senderType === "admin" && row.status !== "read",
  ).length;
  const hasAgentReply = rows.some((row) => row.senderType === "admin");
  const waitingForFirstReply = rows.length > 0 && !hasAgentReply;

  useEffect(() => {
    if (unreadFromTeam > 0) {
      void markRead();
    }
  }, [unreadFromTeam, markRead]);

  useEffect(() => {
    const node = scrollRef.current;
    if (!node) return;
    node.scrollTo({ top: node.scrollHeight, behavior: "smooth" });
  }, [rows.length, sending]);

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
        err instanceof Error ? err.message : "Could not send your message.",
      );
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">CCA Chat Support</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Message the Cosmos Compass Adventure Philippines team about bookings,
          payments, or anything else. Every reply lands in this same thread.
        </p>
      </div>

      <Card className="overflow-hidden">
        <CardContent className="flex flex-col gap-0 p-0">
          <div className="flex flex-wrap items-center gap-3 border-b border-border/70 bg-muted/30 px-4 py-3">
            <div className="grid size-9 shrink-0 place-items-center overflow-hidden rounded-full bg-white ring-1 ring-border/70">
              <BrandLogo className="size-7" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold tracking-tight">
                CCA Chat Support
              </p>
              <p className="text-[11.5px] text-muted-foreground">
                {hasAgentReply
                  ? "Support team · usually replies within a few hours"
                  : "Our agent will be with you soon"}
              </p>
            </div>
            <span className="flex items-center gap-1.5 text-[11px] font-medium text-emerald-700">
              <ShieldCheck className="size-3.5" />
              Secure thread
            </span>
          </div>

          <div
            ref={scrollRef}
            role="log"
            aria-live="polite"
            aria-label="Support conversation"
            className="flex max-h-[26rem] min-h-[18rem] flex-col gap-3 overflow-y-auto overscroll-contain bg-[radial-gradient(circle_at_top,_rgba(14,165,233,0.06),transparent_60%)] px-4 py-5"
          >
            {messages === undefined ? (
              <div className="flex flex-1 items-center justify-center">
                <Loader2 className="size-5 animate-spin text-muted-foreground" />
              </div>
            ) : (
              <>
                {/* Automatic greeting — shown every time the thread is opened */}
                <div className="flex items-end gap-2">
                  <div className="grid size-7 shrink-0 place-items-center overflow-hidden rounded-full bg-white ring-1 ring-border/70">
                    <BrandLogo className="size-5" />
                  </div>
                  <div className="max-w-[85%] rounded-2xl rounded-bl-md border border-border/70 bg-card px-3.5 py-2.5 shadow-sm">
                    <p className="flex items-center gap-1.5 text-[10px] font-semibold tracking-[0.1em] text-primary uppercase">
                      <Sparkles className="size-3" />
                      CCA Chat Support
                    </p>
                    <p className="mt-1.5 text-[13px] leading-6 font-medium text-foreground">
                      Welcome, {user?.name?.split(" ")[0] ?? "traveller"}!
                    </p>
                    <p className="mt-1 text-[13px] leading-6 text-muted-foreground">
                      Our agent will be with you soon. Leave your message below
                      and the team will reply right here in this thread — you can
                      keep the conversation going for as long as you need.
                    </p>
                    <p className="mt-1.5 text-[10px] text-muted-foreground">
                      Automated greeting
                    </p>
                  </div>
                </div>

                {rows.length === 0 && (
                  <div className="mt-1 flex flex-wrap gap-2 pl-9">
                    {SUGGESTIONS.map((suggestion) => (
                      <button
                        key={suggestion}
                        type="button"
                        onClick={() => setDraft(suggestion)}
                        className="rounded-full border border-border/70 bg-card px-3 py-1.5 text-[11.5px] font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:text-primary"
                      >
                        {suggestion}
                      </button>
                    ))}
                  </div>
                )}

                {rows.map((row, index) => {
                  const isGuest = row.senderType === "guest";
                  const previous = rows[index - 1];
                  const showDay =
                    !previous ||
                    new Date(previous.createdAt).toDateString() !==
                      new Date(row.createdAt).toDateString();

                  return (
                    <div key={row._id} className="flex flex-col gap-3">
                      {showDay && (
                        <div className="flex items-center gap-3 py-1">
                          <span className="h-px flex-1 bg-border/60" />
                          <span className="text-[10px] font-medium tracking-[0.1em] text-muted-foreground uppercase">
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
                            "max-w-[78%] rounded-2xl px-3.5 py-2.5 text-[13px] leading-6 shadow-sm",
                            isGuest
                              ? "rounded-br-md bg-primary text-primary-foreground"
                              : "rounded-bl-md border border-border/70 bg-card text-foreground",
                          )}
                        >
                          {!isGuest && (
                            <p className="text-[10px] font-semibold tracking-[0.1em] text-primary uppercase">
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
                                (row.imageUrl ? [row.imageUrl] : [])).map(
                                (url) => (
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
                                      className="max-h-56 w-full rounded-xl object-cover"
                                    />
                                  </a>
                                ),
                              )}
                            </div>
                          )}
                          <p
                            className={cn(
                              "mt-1 flex items-center gap-1 text-[10px]",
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
                          <div className="grid size-7 shrink-0 place-items-center rounded-full bg-muted text-[10px] font-semibold text-muted-foreground overflow-hidden">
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

                {waitingForFirstReply && (
                  <p className="flex items-center gap-1.5 pl-9 text-[11px] text-muted-foreground">
                    <Clock3 className="size-3" />
                    Sent to the team — our agent will be with you soon.
                  </p>
                )}

                {sending && (
                  <p className="flex items-center justify-end gap-1.5 pr-9 text-[11px] text-muted-foreground">
                    <Loader2 className="size-3 animate-spin" />
                    Sending…
                  </p>
                )}
              </>
            )}
          </div>

          <div className="border-t border-border/70 bg-card px-4 py-3">
            {error && (
              <p role="alert" className="mb-2 text-[11.5px] text-destructive">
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
              <div className="mb-2 flex flex-wrap gap-2">
                {pendingPhotos.map((photo) => (
                  <div key={photo.storageId} className="relative">
                    <img
                      src={photo.preview}
                      alt={photo.name}
                      className="size-16 rounded-xl border border-border/70 object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => removePhoto(photo.storageId)}
                      aria-label={`Remove ${photo.name}`}
                      className="absolute -top-1.5 -right-1.5 grid size-5 place-items-center rounded-full bg-red-500 text-white shadow-sm"
                    >
                      <X className="size-3" />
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
                aria-label="Attach a photo"
                title="Attach a photo"
                disabled={
                  sending || uploadingPhotos || pendingPhotos.length >= MAX_PHOTOS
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
                className="min-h-[44px] resize-none text-[13px]"
              />
              <Button
                type="button"
                className="h-11 shrink-0 gap-2 rounded-xl px-4"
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
                <span className="hidden sm:inline">Send</span>
              </Button>
            </div>
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[10.5px] text-muted-foreground">
              <p>Press Enter to send, Shift + Enter for a new line.</p>
              <p className={cn(draft.length > MAX_LENGTH - 200 && "text-amber-600")}>
                {draft.length}/{MAX_LENGTH}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <p className="text-center text-[11.5px] leading-6 text-muted-foreground">
        This thread is private between you and the Cosmos Compass Adventure
        Philippines team. Replies
        are stored in your guest profile, so you can pick up the conversation any
        time.
      </p>
    </div>
  );
}
