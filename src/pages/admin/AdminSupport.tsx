import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { compressImage } from "@/lib/image-compress";
import { toast } from "sonner";
import {
  ChevronLeft,
  ImagePlus,
  Loader2,
  MessageSquare,
  Search,
  Send,
  X,
} from "lucide-react";
import { Input } from "@/components/ui/input";

const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
const MAX_PHOTOS = 5;

type PendingPhoto = { storageId: string; preview: string; name: string };

/** Guest avatar: their photo, or the first letter of name/email. */
function GuestAvatar({
  image,
  name,
  email,
  className,
}: {
  image?: string | null;
  name?: string | null;
  email?: string | null;
  className?: string;
}) {
  const letter = (name?.trim() || email?.trim() || "G")
    .slice(0, 1)
    .toUpperCase();

  if (image) {
    return (
      <img
        src={image}
        alt={name ?? "Guest"}
        className={cn("shrink-0 rounded-full object-cover", className)}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className={cn(
        "grid shrink-0 place-items-center rounded-full bg-gradient-to-br from-[#0b6f9e] to-[#22b8cf] font-semibold text-white",
        className,
      )}
    >
      {letter}
    </span>
  );
}

function timeAgo(value: number) {
  const diff = Date.now() - value;
  const minutes = Math.floor(diff / 60_000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

export default function AdminSupport() {
  // Staff can find a guest by name or email, even a guest who has not written
  // yet, so they can send the first message about a booking.
  const [term, setTerm] = useState("");
  const search = term.trim();
  const conversations = useQuery(api.adminSupport.conversations, {
    search: search.length >= 2 ? search : undefined,
  });
  const [activeId, setActiveId] = useState<Id<"users"> | null>(null);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const threadRef = useRef<HTMLDivElement | null>(null);
  const replyRef = useRef<HTMLTextAreaElement | null>(null);

  // Nothing is opened automatically — the admin picks the conversation first.
  const active = activeId;
  const messages = useQuery(
    api.adminSupport.messages,
    active ? { userId: active } : "skip",
  );
  const reply = useMutation(api.adminSupport.reply);
  const markRead = useMutation(api.adminSupport.markGuestMessagesRead);
  const generateUploadUrl = useMutation(api.uploads.generateUploadUrl);
  const [pendingPhotos, setPendingPhotos] = useState<PendingPhoto[]>([]);
  const [uploadingPhotos, setUploadingPhotos] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const current = conversations?.find((row) => row.userId === active);
  const unreadTotal =
    conversations?.reduce((total, row) => total + row.unread, 0) ?? 0;

  useEffect(() => {
    const node = threadRef.current;
    if (!node) return;
    node.scrollTo({ top: node.scrollHeight, behavior: "smooth" });
  }, [messages?.length, active]);

  function focusReply() {
    // Put the caret in the reply box so a click on a guest message is one step
    // away from a real answer.
    requestAnimationFrame(() => replyRef.current?.focus());
  }

  function openConversation(userId: Id<"users">) {
    setActiveId(userId);
    const row = conversations?.find((item) => item.userId === userId);
    if (row && row.unread > 0) void markRead({ userId });
    focusReply();
  }

  async function addPhotos(files: FileList | null) {
    if (!files || files.length === 0 || !active) return;

    const room = MAX_PHOTOS - pendingPhotos.length;
    if (room <= 0) {
      toast.error(`You can attach up to ${MAX_PHOTOS} photos per message.`);
      return;
    }

    const chosen = Array.from(files).slice(0, room);
    if (files.length > room) {
      toast.error(`Only ${MAX_PHOTOS} photos can go in one message.`);
    }

    const valid: File[] = [];
    for (const file of chosen) {
      if (!file.type.startsWith("image/")) {
        toast.error("Photos only, please.");
        continue;
      }
      if (file.size > MAX_PHOTO_BYTES) {
        toast.error(`${file.name} is larger than 5 MB.`);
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
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not attach that photo.",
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

  async function send() {
    if (!active) return;
    if (!draft.trim() && pendingPhotos.length === 0) return;
    setBusy(true);
    try {
      await reply({
        userId: active,
        text: draft,
        imageStorageIds: pendingPhotos.map((photo) => photo.storageId) as never, 
      });
      await markRead({ userId: active });
      for (const photo of pendingPhotos) URL.revokeObjectURL(photo.preview);
      setPendingPhotos([]);
      setDraft("");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not send the reply.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h2 className="text-xl font-semibold tracking-tight text-slate-900">
          Customer support
        </h2>
        <p className="mt-1 text-[13px] text-muted-foreground">
          Every guest conversation in one inbox. Click a guest message to jump
          straight into the reply box — replies appear instantly on the
          guest&apos;s Customer Support page, and the thread never closes.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[300px_minmax(0,1fr)] lg:items-start">
        <section
          className={cn(
            "overflow-hidden rounded-2xl border border-sky-100 bg-white shadow-sm",
            active && "hidden lg:block",
          )}
        >
          <div className="flex items-center justify-between gap-2 border-b border-sky-100 px-4 py-3">
            <span className="text-[11px] font-semibold tracking-[0.12em] text-slate-500 uppercase">
              Conversations
            </span>
            {unreadTotal > 0 && (
              <span className="rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold text-white">
                {unreadTotal} new
              </span>
            )}
          </div>
          <div className="border-b border-sky-100 px-3 py-2.5">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-slate-400" />
              <Input
                value={term}
                onChange={(event) => setTerm(event.target.value)}
                placeholder="Search guest name or email"
                aria-label="Search guest by name or email"
                className="h-9 rounded-full pl-8 text-[12.5px]"
              />
            </div>
            {search.length === 1 && (
              <p className="text-muted-foreground mt-1.5 text-[10.5px]">
                Type one more letter to search.
              </p>
            )}
          </div>
          {conversations === undefined ? (
            <div className="flex items-center gap-2 px-4 py-6 text-[12.5px] text-muted-foreground">
              <Loader2 className="size-3.5 animate-spin" /> Loading…
            </div>
          ) : conversations.length === 0 ? (
            <p className="px-4 py-6 text-[12.5px] leading-6 text-muted-foreground">
              {search.length >= 2
                ? `No guest matches “${search}”. Check the spelling, or ask for the email on the booking.`
                : "No guest messages yet. Guests can start a conversation from their Customer Support page."}
            </p>
          ) : (
            <ul className="max-h-[240px] divide-y divide-sky-50 overflow-y-auto lg:max-h-[520px]">
              {conversations.map((row) => (
                <li key={row.userId}>
                  <button
                    type="button"
                    onClick={() => openConversation(row.userId)}
                    className={cn(
                      "w-full px-4 py-3 text-left transition-colors",
                      active === row.userId ? "bg-sky-50" : "hover:bg-sky-50/60",
                    )}
                  >
                    <div className="flex items-start gap-2.5">
                      <GuestAvatar
                        image={row.image}
                        name={row.name}
                        email={row.email}
                        className="size-9 text-[12px]"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate text-[12.5px] font-semibold text-slate-900">
                            {row.name}
                          </span>
                          {row.unread > 0 ? (
                            <span className="rounded-full bg-primary px-1.5 py-0.5 text-[9.5px] font-bold text-white">
                              {row.unread}
                            </span>
                          ) : row.lastAt > 0 ? (
                            <span className="shrink-0 text-[10px] text-slate-400">
                              {timeAgo(row.lastAt)}
                            </span>
                          ) : null}
                        </div>
                        <p className="truncate text-[11px] text-muted-foreground">
                          {row.email}
                        </p>
                        <p
                          className={cn(
                            "mt-1 truncate text-[11.5px]",
                            row.unread > 0
                              ? "font-medium text-slate-900"
                              : "text-slate-600",
                          )}
                        >
                          {row.lastFrom === "admin" ? "You: " : ""}
                          {row.lastMessage}
                        </p>
                        {row.lastAt > 0 && (
                          <p className="mt-0.5 text-[10px] text-slate-400 lg:hidden">
                            {timeAgo(row.lastAt)}
                          </p>
                        )}
                      </div>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section
          className={cn(
            "flex min-h-[420px] flex-col overflow-hidden rounded-2xl border border-sky-100 bg-white shadow-sm",
            !active && "hidden lg:flex",
          )}
        >
          <div className="flex items-center justify-between gap-3 border-b border-sky-100 px-4 py-3">
            <div className="flex min-w-0 items-center gap-2.5">
              {current && (
                <button
                  type="button"
                  onClick={() => setActiveId(null)}
                  aria-label="Back to conversations"
                  className="-ml-1 grid size-8 shrink-0 place-items-center rounded-full text-slate-500 hover:bg-sky-50 lg:hidden"
                >
                  <ChevronLeft className="size-4" />
                </button>
              )}
              {current && (
                <GuestAvatar
                  image={current.image}
                  name={current.name}
                  email={current.email}
                  className="size-9 text-[12px]"
                />
              )}
              <div className="min-w-0">
                <p className="truncate text-[13px] font-semibold text-slate-900">
                  {current?.name ?? "Select a conversation"}
                </p>
                <p className="truncate text-[11px] text-muted-foreground">
                  {current?.email ?? ""}
                </p>
              </div>
            </div>
            {current && current.unread > 0 && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-8 rounded-full text-[11px]"
                onClick={() => void markRead({ userId: current.userId })}
              >
                Mark read
              </Button>
            )}
          </div>

          <div
            ref={threadRef}
            className="max-h-[28rem] flex-1 space-y-3 overflow-y-auto overscroll-contain bg-sky-50/40 p-4"
          >
            {!active ? (
              <div className="flex h-full flex-col items-center justify-center text-center">
                <MessageSquare className="size-8 text-slate-300" />
                <p className="mt-2 text-[12.5px] font-medium text-slate-700">
                  No conversation opened yet
                </p>
                <p className="mt-1 max-w-[260px] text-[11.5px] text-muted-foreground">
                  Pick a guest on the left to open their thread, read the
                  messages, and type a reply.
                </p>
              </div>
            ) : messages === undefined ? (
              <div className="flex items-center gap-2 text-[12px] text-muted-foreground">
                <Loader2 className="size-3.5 animate-spin" /> Loading thread…
              </div>
            ) : messages.length === 0 ? (
              <p className="text-[12px] text-muted-foreground">
                No messages in this thread yet. Write the first one below — the
                guest gets a notification.
              </p>
            ) : (
              messages.map((message) => (
                <div
                  key={message._id}
                  className={cn(
                    "flex items-end gap-2",
                    message.senderType === "admin"
                      ? "justify-end"
                      : "justify-start",
                  )}
                >
                  {message.senderType === "guest" && (
                    <GuestAvatar
                      image={current?.image}
                      name={current?.name}
                      email={current?.email}
                      className="size-7 text-[10px]"
                    />
                  )}
                <div
                  role={message.senderType === "guest" ? "button" : undefined}
                  tabIndex={message.senderType === "guest" ? 0 : undefined}
                  title={
                    message.senderType === "guest"
                      ? "Click to reply to this guest"
                      : undefined
                  }
                  onClick={
                    message.senderType === "guest" ? focusReply : undefined
                  }
                  onKeyDown={
                    message.senderType === "guest"
                      ? (event) => {
                          if (event.key === "Enter" || event.key === " ") {
                            event.preventDefault();
                            focusReply();
                          }
                        }
                      : undefined
                  }
                  className={cn(
                    "max-w-[85%] rounded-2xl px-3.5 py-2.5 text-[12.5px] leading-6 shadow-sm",
                    message.senderType === "admin"
                      ? "ml-auto bg-gradient-to-br from-[#0b6f9e] to-[#12a5b8] text-white"
                      : "cursor-pointer bg-white text-slate-700 transition-shadow hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
                  )}
                >
                  {message.text && (
                    <p className="whitespace-pre-wrap">{message.text}</p>
                  )}
                  {(message.imageUrls?.length || message.imageUrl) && (
                    <div className="mt-1 grid grid-cols-2 gap-1">
                      {(message.imageUrls ??
                        (message.imageUrl ? [message.imageUrl] : [])).map(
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
                      "mt-1 text-[9.5px]",
                      message.senderType === "admin"
                        ? "text-white/70"
                        : "text-slate-400",
                    )}
                  >
                    {message.senderType === "admin" ? "You" : "Guest"} ·{" "}
                    {timeAgo(message.createdAt)}
                  </p>
                </div>
                </div>
              ))
            )}
          </div>

          <div className="border-t border-sky-100 p-3">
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
                      className="size-16 rounded-xl border border-sky-100 object-cover"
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
                  !active ||
                  busy ||
                  uploadingPhotos ||
                  pendingPhotos.length >= MAX_PHOTOS
                }
                onClick={() => fileRef.current?.click()}
                className="h-11 w-11 shrink-0 rounded-full"
              >
                {uploadingPhotos ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <ImagePlus className="size-4" />
                )}
              </Button>
              <Textarea
                ref={replyRef}
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                rows={2}
                maxLength={2000}
                placeholder="Write a reply…"
                className="min-h-[46px] resize-none"
                disabled={!active || busy}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey) {
                    event.preventDefault();
                    void send();
                  }
                }}
              />
              <Button
                type="button"
                onClick={() => void send()}
                disabled={
                  !active ||
                  busy ||
                  uploadingPhotos ||
                  (!draft.trim() && pendingPhotos.length === 0)
                }
                className="h-11 gap-2 rounded-full px-4"
              >
                {busy ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
                Send
              </Button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
