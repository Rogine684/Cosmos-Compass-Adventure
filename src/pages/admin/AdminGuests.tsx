import { useMemo, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { Loader2, Search, ShieldBan, ShieldCheck, Trash2, Users } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

type Guest = {
  id: Id<"users">;
  email: string;
  name: string;
  blocked: boolean;
  joinedAt: number;
};

function joinedOn(value: number) {
  return new Date(value).toLocaleDateString("en-PH", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

/**
 * Guest Control: every registered guest with only their Gmail address and the
 * name they chose. No passwords, sessions or personal details are exposed.
 */
export default function AdminGuests() {
  const guests = useQuery(api.adminGuests.list);
  const setBlocked = useMutation(api.adminGuests.setBlocked);
  const removeGuest = useMutation(api.adminGuests.remove);

  const [term, setTerm] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [toDelete, setToDelete] = useState<Guest | null>(null);

  const rows = useMemo(() => {
    const all = guests ?? [];
    const query = term.trim().toLowerCase();
    if (!query) return all;
    return all.filter(
      (guest) =>
        guest.email.toLowerCase().includes(query) ||
        guest.name.toLowerCase().includes(query),
    );
  }, [guests, term]);

  const blockedCount = (guests ?? []).filter((guest) => guest.blocked).length;

  async function toggleBlock(guest: Guest) {
    setBusyId(guest.id);
    try {
      await setBlocked({ userId: guest.id, blocked: !guest.blocked });
      toast.success(
        guest.blocked
          ? `${guest.email} can book and chat again.`
          : `${guest.email} is blocked and signed out.`,
      );
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not update the guest.",
      );
    } finally {
      setBusyId(null);
    }
  }

  async function confirmDelete() {
    if (!toDelete) return;
    setBusyId(toDelete.id);
    try {
      await removeGuest({ userId: toDelete.id });
      toast.success(`${toDelete.email} was deleted.`);
      setToDelete(null);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not delete the guest.",
      );
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-slate-900">
            Guest Control
          </h2>
          <p className="mt-1 text-[13px] text-muted-foreground">
            Registered guests, their Gmail address and chosen name. Block or
            delete accounts that no longer respond.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-sky-50 px-2.5 py-1 text-[11px] font-semibold text-sky-700">
            {guests?.length ?? 0} guests
          </span>
          <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-700">
            {blockedCount} blocked
          </span>
        </div>
      </div>

      <div className="w-full max-w-sm">
        <div className="relative">
          <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
          <Input
            value={term}
            onChange={(event) => setTerm(event.target.value)}
            placeholder="Search by Gmail or name…"
            className="h-10 rounded-full bg-white pl-9"
          />
        </div>
        <p className="mt-1.5 px-1 text-[11px] text-muted-foreground">
          The list filters as you type — no need to press a button.
        </p>
      </div>

      {guests === undefined ? (
        <div className="flex items-center gap-2 rounded-2xl border border-sky-100 bg-white px-4 py-10 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" /> Loading guests…
        </div>
      ) : rows.length === 0 ? (
        <div className="rounded-2xl border border-sky-100 bg-white px-4 py-10 text-center text-[12.5px] text-muted-foreground">
          {guests.length === 0
            ? "No guest accounts yet. New registrations appear here."
            : "No guest matches that search."}
        </div>
      ) : (
        <ul className="divide-y divide-sky-50 overflow-hidden rounded-2xl border border-sky-100 bg-white shadow-sm">
          {rows.map((guest) => (
            <li
              key={guest.id}
              className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="grid size-9 shrink-0 place-items-center rounded-full bg-sky-50 text-primary">
                  <Users className="size-4" />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-semibold text-slate-900">
                    {guest.name || "Guest"}
                  </p>
                  <p className="truncate text-[11.5px] text-slate-500">
                    {guest.email}
                  </p>
                  <p className="text-[10.5px] text-slate-400">
                    Registered {joinedOn(guest.joinedAt)}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={
                    guest.blocked
                      ? "rounded-full bg-rose-50 px-2.5 py-1 text-[10.5px] font-semibold text-rose-700"
                      : "rounded-full bg-emerald-50 px-2.5 py-1 text-[10.5px] font-semibold text-emerald-700"
                  }
                >
                  {guest.blocked ? "Blocked" : "Active"}
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={busyId === guest.id}
                  onClick={() => toggleBlock(guest)}
                  className="h-9 gap-1.5 rounded-full px-3.5 text-[12px]"
                >
                  {busyId === guest.id ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : guest.blocked ? (
                    <ShieldCheck className="size-3.5" />
                  ) : (
                    <ShieldBan className="size-3.5" />
                  )}
                  {guest.blocked ? "Unblock" : "Block"}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={busyId === guest.id}
                  onClick={() => setToDelete(guest)}
                  className="h-9 gap-1.5 rounded-full px-3.5 text-[12px] text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                >
                  <Trash2 className="size-3.5" />
                  Delete
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <AlertDialog
        open={toDelete !== null}
        onOpenChange={(open) => {
          if (!open) setToDelete(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this guest account?</AlertDialogTitle>
            <AlertDialogDescription>
              {toDelete
                ? `${toDelete.name || "This guest"} (${toDelete.email}) is removed permanently and can no longer sign in. Their past bookings stay on record.`
                : ""}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-full">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              className="rounded-full bg-rose-600 text-white hover:bg-rose-700"
            >
              Delete account
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
