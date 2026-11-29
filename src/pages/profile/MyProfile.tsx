import { useMutation, useQuery } from "convex/react";
import { useState, useTransition } from "react";
import { api } from "@/convex/_generated/api";
import { useAuth } from "@/hooks/use-auth";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { initials } from "@/lib/format";
import { ImageUpload } from "@/components/image-upload";
import { FestivePanel } from "@/components/christmas";
import {
  User,
  Camera,
  Mail,
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
  Loader2,
  Save,
} from "lucide-react";

function VerificationBadge({ verified }: { verified: boolean }) {
  return verified ? (
    <Badge
      variant="secondary"
      className="gap-1.5 bg-emerald-500/10 text-emerald-700 border-0"
    >
      <CheckCircle2 className="size-3.5" />
      Email verified
    </Badge>
  ) : (
    <Badge
      variant="secondary"
      className="gap-1.5 bg-amber-500/10 text-amber-700 border-0"
    >
      <AlertCircle className="size-3.5" />
      Verification pending
    </Badge>
  );
}

function RoleBadge({ role }: { role?: string | null }) {
  const label = role || "Guest";
  return (
    <Badge
      variant="secondary"
      className="gap-1.5 bg-muted text-muted-foreground border-0"
    >
      <ShieldCheck className="size-3.5" />
      {label}
    </Badge>
  );
}

export default function MyProfile() {
  const { user } = useAuth();
  const profile = useQuery(api.profile.getProfile);
  const updateProfile = useMutation(api.profile.updateProfile);
  const [draft, setDraft] = useState<{
    name: string;
    image: string;
  } | null>(null);
  const [saving, startSave] = useTransition();

  const name = draft?.name ?? profile?.name ?? "";
  const image = draft?.image ?? profile?.image ?? "";

  function handleChange(value: { name?: string; image?: string }) {
    setDraft({ name, image, ...value });
  }

  async function handleSave() {
    const isDirtyNow =
      name !== profile?.name ||
      image !== profile?.image ||
      !(
        (name === "" || name === profile?.name) &&
        (image === "" || image === profile?.image) &&
        !profile?.name &&
        !profile?.image
      );

    if (!isDirtyNow) {
      return;
    }

    startSave(async () => {
      await updateProfile({
        name: name.trim() || undefined,
        image: image.trim().startsWith("data:")
          ? undefined
          : image.trim() || undefined,
      });
      setDraft(null);
    });
  }

  const isDirtyNow =
    name !== profile?.name ||
    image !== profile?.image ||
    !(
      (name === "" || name === profile?.name) &&
      (image === "" || image === profile?.image) &&
      !profile?.name &&
      !profile?.image
    );

  const isDirty = isDirtyNow;

  if (!profile) {
    return null;
  }

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6 px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
      <FestivePanel>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-semibold tracking-tight text-white">
            My Profile
          </h1>
          <Button
            size="sm"
            disabled={!isDirty || saving}
            onClick={handleSave}
            className="gap-2 bg-amber-300 text-[#7a0f1c] hover:bg-amber-200"
          >
            {saving ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Save className="size-4" />
            )}
            Save changes
          </Button>
        </div>
      </FestivePanel>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <User className="size-4 text-primary" />
                Profile details
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="space-y-4">
                <div>
                  <Label htmlFor="name" className="text-xs">
                    Display name
                  </Label>
                  <Input
                    id="name"
                    value={name}
                    onChange={(e) => handleChange({ name: e.target.value })}
                    placeholder="Maria Santos"
                    aria-describedby="name-desc"
                  />
                  <p
                    id="name-desc"
                    className="mt-1.5 text-[11px] text-muted-foreground"
                  >
                    This appears on your booking confirmations and profile page.
                  </p>
                </div>

                <div>
                  <Label htmlFor="image" className="text-xs">
                    Upload image
                  </Label>
                  <ImageUpload
                    label="Upload image"
                    value={image}
                    onChange={(next) => handleChange({ image: next })}
                    hint="Upload a PNG or JPG from your device."
                    previewClassName="aspect-square w-24 h-24"
                  />
                </div>
              </div>

              <Separator />

              <div>
                <div className="flex items-center justify-between mb-2">
                  <Label className="text-xs">Photo preview</Label>
                  {image && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="text-destructive text-[11px]"
                      onClick={() => handleChange({ image: "" })}
                    >
                      Remove
                    </Button>
                  )}
                </div>
                <div className="flex items-center gap-4 rounded-xl border border-border/70 bg-muted/30 p-4">
                  <Avatar className="size-14">
                    <AvatarImage src={image || undefined} />
                    <AvatarFallback className="text-lg font-semibold">
                      {initials(profile.name, user?.email)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold truncate">
                      {profile.name?.trim() ||
                        user?.email?.split("@")[0] ||
                        "Traveller"}
                    </p>
                    <p className="text-xs text-muted-foreground truncate">
                      {image
                        ? "Photo uploaded and saved."
                        : "No profile photo yet."}
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Camera className="size-4 text-primary" />
                Display preferences
              </CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground space-y-3 leading-relaxed">
              <p>
                Your display name is shown to guides and support when you book
                or message us.
              </p>
              <p>
                Your profile photo is visible only to your booked trips and to
                customer support when you contact us.
              </p>
              <p className="text-[11.5px]">
                Changes save immediately and appear the next time you sign in on
                a shared device.
              </p>
            </CardContent>
          </Card>
        </div>

        <aside className="space-y-6 lg:sticky lg:top-24">
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Mail className="size-4 text-primary" />
                Account identity
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-start justify-between gap-4 rounded-lg border border-border/70 bg-muted/30 p-3">
                <div className="min-w-0">
                  <p className="text-[10.5px] font-semibold tracking-[0.18em] uppercase text-muted-foreground">
                    Email address
                  </p>
                  <p className="mt-1 text-sm font-medium truncate">
                    {user?.email || "—"}
                  </p>
                </div>
                <VerificationBadge
                  verified={Boolean(profile.emailVerificationTime)}
                />
              </div>

              <div className="flex items-center justify-between rounded-lg border border-border/70 bg-muted/30 p-3">
                <div className="min-w-0">
                  <p className="text-[10.5px] font-semibold tracking-[0.18em] uppercase text-muted-foreground">
                    Account role
                  </p>
                  <p className="mt-1 text-sm font-medium">
                    {profile.role || "Guest"}
                  </p>
                </div>
                <RoleBadge role={profile.role} />
              </div>

              {user?.email && profile.emailVerificationTime && (
                <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-3 text-xs text-emerald-700 leading-relaxed">
                  This email has been verified. Addresses from Gmail are
                  verified automatically when the account is created.
                </div>
              )}

              {!profile.emailVerificationTime && user?.email && (
                <div className="rounded-lg border border-amber-500/20 bg-amber-500/5 p-3 text-xs text-amber-700 leading-relaxed">
                  Verification is pending. Please complete the OTP step during
                  signup to fully verify this email address.
                </div>
              )}
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  );
}
