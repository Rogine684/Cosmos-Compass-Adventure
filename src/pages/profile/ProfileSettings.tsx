import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { Link } from "react-router";
import { api } from "@/convex/_generated/api";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  AlertCircle,
  CheckCircle2,
  KeyRound,
  Loader2,
  Mail,
  Save,
  ShieldCheck,
  User,
} from "lucide-react";
import { ImageUpload } from "@/components/image-upload";

export default function ProfileSettings() {
  const { user } = useAuth();
  const profile = useQuery(api.profile.getProfile);
  const updateProfile = useMutation(api.profile.updateProfile);

  const [draft, setDraft] = useState<{
    name: string;
    image: string;
  } | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const name = draft?.name ?? profile?.name ?? "";
  const image = draft?.image ?? profile?.image ?? "";

  const email = profile?.email ?? user?.email ?? "";
  const verified = Boolean(profile?.emailVerificationTime);

  async function handleSave() {
    setError(null);
    setSaved(false);
    setSaving(true);
    try {
      await updateProfile({
        name: name.trim(),
        image: image.trim() || undefined,
      });
      setDraft(null);
      setSaved(true);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not save your settings.",
      );
    } finally {
      setSaving(false);
    }
  }

  if (profile === undefined) {
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="size-4 animate-spin" /> Loading your settings…
      </div>
    );
  }

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          Profile Settings
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Manage your account details and the security of your guest account.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <User className="size-4 text-primary" /> Account details
          </CardTitle>
          <CardDescription>
            This name appears on your bookings and in chat support.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="settings-name" className="text-xs">
              Display name
            </Label>
            <Input
              id="settings-name"
              value={name}
              onChange={(event) => {
                setDraft({ name: event.target.value, image });
                setSaved(false);
              }}
              placeholder="Juan Dela Cruz"
              maxLength={100}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="settings-image" className="text-xs">
              Upload image
            </Label>
            <ImageUpload
              label="Upload image"
              value={image}
              onChange={(next) => {
                setDraft({ name, image: next });
                setSaved(false);
              }}
              hint="Upload a PNG or JPG from your device."
              previewClassName="aspect-square w-24 h-24"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="settings-email" className="text-xs">
              Gmail address
            </Label>
            <Input id="settings-email" value={email} readOnly disabled />
                      <p className="text-[11px] text-muted-foreground">
                Your email address is tied to your sign-in and can&apos;t be
                changed here.
              </p>
          <p className="text-[11px] text-muted-foreground">
            Your profile photo can also appear on the homepage if no admin has
            set one yet.
          </p>
          </div>

          {error && (
            <p role="alert" className="text-[12px] text-destructive">
              {error}
            </p>
          )}
          {saved && (
            <p className="flex items-center gap-1.5 text-[12px] text-emerald-700">
              <CheckCircle2 className="size-3.5" /> Settings saved.
            </p>
          )}

          <div className="flex justify-end">
            <Button
              type="button"
              className="gap-2"
              disabled={saving}
              onClick={() => void handleSave()}
            >
              {saving ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Save className="size-4" />
              )}
              Save changes
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <ShieldCheck className="size-4 text-primary" /> Security
          </CardTitle>
          <CardDescription>
            How your account is protected and how to change your password.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-sm">
              <Mail className="size-4 text-muted-foreground" />
              <span>Email verification</span>
            </div>
            {verified ? (
              <Badge
                variant="secondary"
                className="gap-1.5 border-0 bg-emerald-500/10 text-emerald-700"
              >
                <CheckCircle2 className="size-3.5" /> Verified
              </Badge>
            ) : (
              <Badge
                variant="secondary"
                className="gap-1.5 border-0 bg-amber-500/10 text-amber-700"
              >
                <AlertCircle className="size-3.5" /> Pending
              </Badge>
            )}
          </div>

          <Separator />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="flex items-center gap-2 text-sm">
                <KeyRound className="size-4 text-muted-foreground" />
                Password
              </p>
              <p className="mt-1 text-[11.5px] text-muted-foreground">
                We&apos;ll email a one-time code to {email || "your Gmail"} so
                you can choose a new password.
              </p>
            </div>
            <Button asChild variant="outline" size="sm" className="gap-2">
              <Link to="/forgot-password">Change password</Link>
            </Button>
          </div>

          <Separator />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm">Account role</p>
              <p className="mt-1 text-[11.5px] text-muted-foreground">
                Assigned automatically when your account was created.
              </p>
            </div>
            <Badge variant="secondary" className="border-0 bg-muted capitalize">
              {profile?.role ?? "Guest"}
            </Badge>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
