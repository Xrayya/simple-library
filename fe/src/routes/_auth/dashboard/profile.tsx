import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "#/components/ui/avatar.tsx";
import { Badge } from "#/components/ui/badge.tsx";
import { Button } from "#/components/ui/button.tsx";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "#/components/ui/card.tsx";
import { Input } from "#/components/ui/input.tsx";
import { Separator } from "#/components/ui/separator.tsx";
import { Skeleton } from "#/components/ui/skeleton.tsx";
import { toast } from "#/components/ui/toast.tsx";
import { UserRole } from "#/data.ts";
import { backend } from "#/lib/backend.ts";
import { currentUserProfileOptions } from "#/lib/query.ts";
import { Route as dashboardRoute } from "#/routes/_auth/dashboard/index.tsx";
import { useForm } from "@tanstack/react-form";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  BookOpen,
  CheckCircle,
  Clock,
  IdCard,
  Laptop,
  Loader2,
  Mail,
  Moon,
  Save,
  ShieldCheck,
  Sun,
  User,
} from "lucide-react";
import { useState } from "react";
import { useTheme } from "#/components/theme-provider.tsx";

export const Route = createFileRoute("/_auth/dashboard/profile")({
  component: ProfilePage,
});

function ProfilePage() {
  const queryClient = useQueryClient();
  const { data: profile, isLoading } = useQuery(currentUserProfileOptions());

  if (isLoading || !profile) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <Skeleton className="size-10 rounded-md" />
          <div className="space-y-2">
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-4 w-72" />
          </div>
        </div>
        <div className="grid gap-6 md:grid-cols-3">
          <Skeleton className="h-80 rounded-xl md:col-span-1" />
          <Skeleton className="h-96 rounded-xl md:col-span-2" />
        </div>
      </div>
    );
  }

  return <ProfileContent profile={profile} queryClient={queryClient} />;
}

interface ProfileContentProps {
  profile: NonNullable<
    ReturnType<typeof currentUserProfileOptions> extends {
      queryFn: () => Promise<infer T>;
    }
      ? T
      : never
  >;
  queryClient: ReturnType<typeof useQueryClient>;
}

function ProfileContent({ profile, queryClient }: ProfileContentProps) {
  const { theme, setTheme } = useTheme();
  const [avatarPreviewUrl, setAvatarPreviewUrl] = useState<string>(
    profile.image || "",
  );

  const updateMutation = useMutation({
    mutationFn: async (values: { name: string; image: string }) => {
      const res = await backend.users.me.$patch({
        json: {
          name: values.name.trim(),
          image: values.image.trim(),
        },
      });

      if (!res.ok) {
        const errorData = (await res.json().catch(() => null)) as {
          error?: { message?: string };
          message?: string;
        } | null;
        throw new Error(
          errorData?.error?.message ||
            errorData?.message ||
            "Failed to update profile",
        );
      }

      return res.json();
    },
    onSuccess: (updatedProfile) => {
      toast.add({
        type: "success",
        description: "Your profile has been successfully updated.",
      });
      queryClient.setQueryData(["current-user-profile"], updatedProfile);
      queryClient.invalidateQueries({ queryKey: ["admin-users"] });
      setAvatarPreviewUrl(updatedProfile.image || "");
    },
    onError: (err: Error) => {
      toast.add({
        type: "error",
        description: err.message || "Failed to update profile.",
      });
    },
  });

  const form = useForm({
    defaultValues: {
      name: profile.name,
      image: profile.image || "",
    },
    onSubmit: async ({ value }) => {
      await updateMutation.mutateAsync(value);
    },
  });

  const initials = profile.name
    ? profile.name
        .split(" ")
        .map((n) => n[0])
        .join("")
        .toUpperCase()
        .slice(0, 2)
    : "U";

  const isAdmin = profile.role === UserRole.Admin;
  const maxAllowedLoans = 5;
  const remainingAllowance = Math.max(
    0,
    maxAllowedLoans - profile.activeLoansCount,
  );

  return (
    <div className="space-y-6">
      {/* Page Navigation & Title */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link
            to={dashboardRoute.to}
            className="mb-2 inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="size-3.5" />
            Back to Catalog
          </Link>
          <h1 className="text-2xl font-bold tracking-tight">
            Profile & Account
          </h1>
          <p className="text-sm text-muted-foreground">
            Manage your personal profile, credentials, and library membership
            standing.
          </p>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        {/* Left Column: Patron Identity & Appearance */}
        <div className="space-y-6 md:col-span-1">
          <Card>
            <CardHeader className="text-center">
              <div className="mx-auto mb-3">
                <Avatar className="size-24 border-2 border-border shadow-md">
                  {avatarPreviewUrl ? (
                    <AvatarImage
                      src={avatarPreviewUrl}
                      alt={profile.name}
                      onError={() => {
                        // Silently fall back to initials if invalid image URL
                      }}
                    />
                  ) : null}
                  <AvatarFallback className="text-2xl font-semibold">
                    {initials}
                  </AvatarFallback>
                </Avatar>
              </div>
              <CardTitle className="text-lg">{profile.name}</CardTitle>
              <CardDescription className="flex items-center justify-center gap-1.5 break-all">
                <Mail className="size-3.5 shrink-0" />
                <span>{profile.email}</span>
              </CardDescription>
              <div className="mt-2 flex justify-center">
                {isAdmin ? (
                  <Badge variant="default" className="gap-1">
                    <ShieldCheck className="size-3" />
                    Librarian / Staff
                  </Badge>
                ) : (
                  <Badge variant="secondary" className="gap-1">
                    <User className="size-3" />
                    Library Patron
                  </Badge>
                )}
              </div>
            </CardHeader>

            <CardContent className="space-y-4 pt-2">
              <Separator />
              <div className="space-y-3 text-sm">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-muted-foreground">
                    <IdCard className="size-4" />
                    Patron ID
                  </span>
                  <span className="font-mono text-xs text-foreground">
                    {profile.id.slice(0, 8)}…
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-muted-foreground">
                    <BookOpen className="size-4" />
                    Active Loans
                  </span>
                  <Badge
                    variant={
                      profile.activeLoansCount > 0 ? "outline" : "secondary"
                    }
                  >
                    {profile.activeLoansCount} / {maxAllowedLoans}
                  </Badge>
                </div>

                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-muted-foreground">
                    <Clock className="size-4" />
                    Available Quota
                  </span>
                  <span className="text-xs font-medium text-foreground">
                    {remainingAllowance} books remaining
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-muted-foreground">
                    <CheckCircle className="size-4 text-emerald-500" />
                    Account Standing
                  </span>
                  <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                    Good Standing
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Theme & Appearance Card */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <Sun className="size-4 text-primary" />
                Appearance
              </CardTitle>
              <CardDescription>
                Customize application interface theme.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-3 gap-2">
                <Button
                  type="button"
                  variant={theme === "light" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setTheme("light")}
                  className="flex h-auto flex-col gap-1.5 py-2.5"
                >
                  <Sun className="size-4" />
                  <span className="text-xs">Light</span>
                </Button>
                <Button
                  type="button"
                  variant={theme === "dark" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setTheme("dark")}
                  className="flex h-auto flex-col gap-1.5 py-2.5"
                >
                  <Moon className="size-4" />
                  <span className="text-xs">Dark</span>
                </Button>
                <Button
                  type="button"
                  variant={theme === "system" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setTheme("system")}
                  className="flex h-auto flex-col gap-1.5 py-2.5"
                >
                  <Laptop className="size-4" />
                  <span className="text-xs">System</span>
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Card: Edit Profile Information */}
        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle>Edit Profile Details</CardTitle>
            <CardDescription>
              Update your public display name and avatar picture across Simple
              Library.
            </CardDescription>
          </CardHeader>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              e.stopPropagation();
              form.handleSubmit();
            }}
          >
            <CardContent className="space-y-5">
              {/* Display Name Field */}
              <form.Field
                name="name"
                validators={{
                  onChange: ({ value }) => {
                    if (!value || value.trim().length < 2) {
                      return "Full name must be at least 2 characters.";
                    }
                    if (value.trim().length > 100) {
                      return "Full name must be at most 100 characters.";
                    }
                    return undefined;
                  },
                }}
              >
                {(field) => (
                  <div className="space-y-1.5">
                    <label
                      htmlFor={field.name}
                      className="text-sm font-medium leading-none text-foreground"
                    >
                      Full Name
                    </label>
                    <Input
                      id={field.name}
                      name={field.name}
                      value={field.state.value}
                      onBlur={field.handleBlur}
                      onChange={(e) => field.handleChange(e.target.value)}
                      placeholder="e.g. John Doe"
                      disabled={updateMutation.isPending}
                    />
                    {field.state.meta.errors.length > 0 && (
                      <p className="text-xs font-medium text-destructive">
                        {field.state.meta.errors[0]}
                      </p>
                    )}
                  </div>
                )}
              </form.Field>

              {/* Avatar URL Field */}
              <form.Field
                name="image"
                validators={{
                  onChange: ({ value }) => {
                    if (value && value.trim().length > 0) {
                      try {
                        new URL(value);
                      } catch {
                        return "Please enter a valid image URL (e.g. https://...).";
                      }
                    }
                    return undefined;
                  },
                }}
              >
                {(field) => (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label
                        htmlFor={field.name}
                        className="text-sm font-medium leading-none text-foreground"
                      >
                        Avatar URL
                      </label>
                      {field.state.value && (
                        <button
                          type="button"
                          onClick={() => {
                            field.handleChange("");
                            setAvatarPreviewUrl("");
                          }}
                          className="text-xs text-muted-foreground hover:text-foreground"
                        >
                          Clear image
                        </button>
                      )}
                    </div>
                    <div className="relative">
                      <Input
                        id={field.name}
                        name={field.name}
                        value={field.state.value}
                        onBlur={field.handleBlur}
                        onChange={(e) => {
                          field.handleChange(e.target.value);
                          setAvatarPreviewUrl(e.target.value);
                        }}
                        placeholder="https://images.unsplash.com/photo-..."
                        disabled={updateMutation.isPending}
                      />
                    </div>
                    {field.state.meta.errors.length > 0 ? (
                      <p className="text-xs font-medium text-destructive">
                        {field.state.meta.errors[0]}
                      </p>
                    ) : (
                      <p className="text-xs text-muted-foreground">
                        Provide a direct image URL for your profile picture, or
                        leave empty for initials.
                      </p>
                    )}
                  </div>
                )}
              </form.Field>

              {/* Email Address (Read-only) */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="profile-email"
                    className="text-sm font-medium leading-none text-foreground"
                  >
                    Email Address
                  </label>
                  <Badge variant="outline" className="text-[10px] font-normal">
                    Verified Account
                  </Badge>
                </div>
                <Input
                  id="profile-email"
                  value={profile.email}
                  disabled
                  readOnly
                  className="cursor-not-allowed bg-muted text-muted-foreground"
                />
                <p className="text-xs text-muted-foreground">
                  Your email is linked to your Google OAuth identity and cannot
                  be edited manually.
                </p>
              </div>
            </CardContent>

            <Separator className="my-2" />

            <CardFooter className="flex items-center justify-between pt-4">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  form.reset();
                  setAvatarPreviewUrl(profile.image || "");
                }}
                disabled={updateMutation.isPending || !form.state.isDirty}
              >
                Reset
              </Button>

              <form.Subscribe
                selector={(state) => [state.canSubmit, state.isSubmitting]}
              >
                {([canSubmit, isSubmitting]) => (
                  <Button
                    type="submit"
                    size="sm"
                    disabled={
                      !canSubmit || isSubmitting || updateMutation.isPending
                    }
                    className="gap-1.5"
                  >
                    {updateMutation.isPending || isSubmitting ? (
                      <>
                        <Loader2 className="size-4 animate-spin" />
                        Saving…
                      </>
                    ) : (
                      <>
                        <Save className="size-4" />
                        Save Changes
                      </>
                    )}
                  </Button>
                )}
              </form.Subscribe>
            </CardFooter>
          </form>
        </Card>
      </div>
    </div>
  );
}
