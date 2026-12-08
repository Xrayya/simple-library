import { signIn, useSession } from "@hono/auth-js/react";
import { useForm } from "@tanstack/react-form";
import { useMutation } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, BookOpen, LoaderCircle, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import { z } from "zod";
import { Badge } from "#/components/ui/badge.tsx";
import { Button } from "#/components/ui/button.tsx";
import { ThemeToggle } from "#/components/theme-toggle.tsx";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "#/components/ui/card.tsx";
import { Checkbox } from "#/components/ui/checkbox.tsx";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldSeparator,
  FieldSet,
} from "#/components/ui/field.tsx";
import { Input } from "#/components/ui/input.tsx";
import { Skeleton } from "#/components/ui/skeleton.tsx";
import { toast } from "#/components/ui/toast.tsx";
import { backend } from "#/lib/backend.ts";
import { Route as homeRoute } from "#/routes/index.tsx";
import { Route as dashboardRoute } from "#/routes/_auth/dashboard/index.tsx";
import { Route as loginRoute } from "#/routes/login.tsx";

const searchSchema = z.object({
  role: z.string().optional(),
});

export const Route = createFileRoute("/register")({
  validateSearch: searchSchema,
  component: RouteComponent,
});

const registerSchema = z
  .object({
    username: z
      .string()
      .min(3, "Username must be at least 3 characters")
      .max(50, "Username must not exceed 50 characters"),
    email: z.email("Invalid email address"),
    password: z.string().min(6, "Password must be at least 6 characters"),
    confirmPassword: z.string().min(1, "Please confirm your password"),
    isAdmin: z.boolean().default(false),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

function RouteComponent() {
  const navigate = useNavigate();
  const search = Route.useSearch();
  const { status } = useSession();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (status === "authenticated") {
      navigate({ to: dashboardRoute.to, replace: true });
    }
  }, [status, navigate]);

  const register = useMutation({
    mutationFn: async (registerInfo: {
      username: string;
      email: string;
      password: string;
      role: number;
    }) => {
      setErrorMessage(null);
      const response = await backend.auth.register.$post({
        json: {
          username: registerInfo.username,
          email: registerInfo.email,
          password: registerInfo.password,
          role: registerInfo.role,
        },
      });

      if (!response.ok) {
        const payload = (await response.json()) as {
          error?: { message?: string; name?: string };
        };
        throw new Error(
          payload?.error?.message || "An error occurred during registration",
        );
      }

      return response.json();
    },
    onSuccess: () => {
      toast.add({
        type: "success",
        description: "Registered successfully! Please sign in.",
      });

      setTimeout(() => {
        navigate({ to: loginRoute.to });
      }, 500);
    },
    onError: (err: Error) => {
      setErrorMessage(err.message || "Registration failed");
      toast.add({
        type: "error",
        description: err.message || "Registration failed",
      });
    },
  });

  const form = useForm({
    defaultValues: {
      username: "",
      email: "",
      password: "",
      confirmPassword: "",
      isAdmin: search.role === "admin",
    },
    onSubmit: async ({ value }) => {
      const parsed = registerSchema.safeParse(value);
      if (!parsed.success) {
        setErrorMessage(
          parsed.error.issues[0]?.message ||
            "Please fix the errors in the form",
        );
        return;
      }
      await register.mutateAsync({
        username: value.username,
        email: value.email,
        password: value.password,
        role: value.isAdmin ? 1 : 0,
      });
    },
  });

  const handleGoogleRegisterClick = () => {
    signIn("google", { callbackUrl: dashboardRoute.to });
  };

  if (status === "loading" || status === "authenticated") {
    return (
      <div className="flex h-screen w-screen items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <Skeleton className="h-10 w-10 rounded-full" />
          <Skeleton className="h-4 w-32" />
        </div>
      </div>
    );
  }

  return (
    <div className="relative flex min-h-svh flex-col items-center justify-center gap-6 bg-muted p-6 md:p-10">
      <div className="absolute top-4 left-4 z-10">
        <Link to={homeRoute.to}>
          <Button
            variant="ghost"
            size="sm"
            className="gap-1.5 text-xs text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="size-3.5" />
            Back to Home
          </Button>
        </Link>
      </div>
      <div className="absolute top-4 right-4 z-10">
        <ThemeToggle />
      </div>
      <div className="flex w-full max-w-sm flex-col gap-6">
        <Link
          to={homeRoute.to}
          className="flex items-center gap-2 self-center font-semibold text-lg transition-opacity hover:opacity-80"
        >
          <div className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <BookOpen className="size-4" />
          </div>
          Simple Library
        </Link>
        <div className="flex flex-col gap-6">
          <Card>
            <CardHeader className="text-center">
              <CardTitle className="text-xl">Create an account</CardTitle>
              <CardDescription>
                Join Simple Library to explore and borrow books
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  form.handleSubmit();
                }}
              >
                <form.Subscribe
                  selector={(state) => [state.canSubmit, state.isSubmitting]}
                >
                  {([canSubmit, isSubmitting]) => (
                    <FieldSet>
                      <FieldGroup>
                        <Field>
                          <Button
                            variant="outline"
                            type="button"
                            disabled={isSubmitting || register.isPending}
                            onClick={handleGoogleRegisterClick}
                            className="w-full"
                          >
                            <svg
                              xmlns="http://www.w3.org/2000/svg"
                              viewBox="0 0 24 24"
                              className="size-4 mr-2"
                            >
                              <path
                                d="M12.48 10.92v3.28h7.84c-.24 1.84-.853 3.187-1.787 4.133-1.147 1.147-2.933 2.4-6.053 2.4-4.827 0-8.6-3.893-8.6-8.72s3.773-8.72 8.6-8.72c2.6 0 4.507 1.027 5.907 2.347l2.307-2.307C18.747 1.44 16.133 0 12.48 0 5.867 0 .307 5.387.307 12s5.56 12 12.173 12c3.573 0 6.267-1.173 8.373-3.36 2.16-2.16 2.84-5.213 2.84-7.667 0-.76-.053-1.467-.173-2.053H12.48z"
                                fill="currentColor"
                              />
                            </svg>
                            Register with Google
                          </Button>
                          <FieldDescription className="text-center text-[11px] text-muted-foreground mt-1">
                            Google sign-in registers as a Patron. For Admin
                            features, use credentials below.
                          </FieldDescription>
                        </Field>
                        <FieldSeparator className="*:data-[slot=field-separator-content]:bg-card">
                          Or Register with credentials
                        </FieldSeparator>

                        {errorMessage && (
                          <FieldError>{errorMessage}</FieldError>
                        )}

                        <form.Field
                          name="username"
                          validators={{
                            onChange: ({ value }) => {
                              if (!value) return "Username is required";
                              if (value.length < 3)
                                return "Username must be at least 3 characters";
                              if (value.length > 50)
                                return "Username must not exceed 50 characters";
                              return undefined;
                            },
                          }}
                        >
                          {(field) => (
                            <Field>
                              <FieldLabel htmlFor={field.name}>
                                Username
                              </FieldLabel>
                              <Input
                                type="text"
                                id={field.name}
                                name={field.name}
                                disabled={isSubmitting || register.isPending}
                                value={field.state.value}
                                onBlur={field.handleBlur}
                                onChange={(e) =>
                                  field.handleChange(e.target.value)
                                }
                                placeholder="johndoe"
                                required
                              />
                              {field.state.meta.isTouched &&
                                field.state.meta.errors.length > 0 && (
                                  <FieldError>
                                    {field.state.meta.errors
                                      .map((err) =>
                                        typeof err === "string"
                                          ? err
                                          : ((
                                              err as unknown as {
                                                message?: string;
                                              }
                                            )?.message ?? String(err)),
                                      )
                                      .join(", ")}
                                  </FieldError>
                                )}
                            </Field>
                          )}
                        </form.Field>

                        <form.Field
                          name="email"
                          validators={{
                            onChange: ({ value }) => {
                              if (!value)
                                return "Valid email address is required";
                              if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
                                return "Valid email address is required";
                              }
                              return undefined;
                            },
                          }}
                        >
                          {(field) => (
                            <Field>
                              <FieldLabel htmlFor={field.name}>
                                Email
                              </FieldLabel>
                              <Input
                                type="email"
                                id={field.name}
                                name={field.name}
                                disabled={isSubmitting || register.isPending}
                                value={field.state.value}
                                onBlur={field.handleBlur}
                                onChange={(e) =>
                                  field.handleChange(e.target.value)
                                }
                                placeholder="m@example.com"
                                required
                              />
                              {field.state.meta.isTouched &&
                                field.state.meta.errors.length > 0 && (
                                  <FieldError>
                                    {field.state.meta.errors
                                      .map((err) =>
                                        typeof err === "string"
                                          ? err
                                          : ((
                                              err as unknown as {
                                                message?: string;
                                              }
                                            )?.message ?? String(err)),
                                      )
                                      .join(", ")}
                                  </FieldError>
                                )}
                            </Field>
                          )}
                        </form.Field>

                        <form.Field
                          name="password"
                          validators={{
                            onChange: ({ value }) => {
                              if (!value) return "Password is required";
                              if (value.length < 6)
                                return "Password must be at least 6 characters";
                              return undefined;
                            },
                          }}
                        >
                          {(field) => (
                            <Field>
                              <FieldLabel htmlFor={field.name}>
                                Password
                              </FieldLabel>
                              <Input
                                type="password"
                                id={field.name}
                                name={field.name}
                                disabled={isSubmitting || register.isPending}
                                value={field.state.value}
                                onBlur={field.handleBlur}
                                onChange={(e) =>
                                  field.handleChange(e.target.value)
                                }
                                placeholder="••••••••"
                                required
                              />
                              {field.state.meta.isTouched &&
                                field.state.meta.errors.length > 0 && (
                                  <FieldError>
                                    {field.state.meta.errors
                                      .map((err) =>
                                        typeof err === "string"
                                          ? err
                                          : ((
                                              err as unknown as {
                                                message?: string;
                                              }
                                            )?.message ?? String(err)),
                                      )
                                      .join(", ")}
                                  </FieldError>
                                )}
                            </Field>
                          )}
                        </form.Field>

                        <form.Field
                          name="confirmPassword"
                          validators={{
                            onChangeListenTo: ["password"],
                            onChange: ({ value, fieldApi }) => {
                              if (!value) return "Please confirm password";
                              if (
                                value !==
                                fieldApi.form.getFieldValue("password")
                              ) {
                                return "Passwords do not match";
                              }
                              return undefined;
                            },
                          }}
                        >
                          {(field) => (
                            <Field>
                              <FieldLabel htmlFor={field.name}>
                                Confirm Password
                              </FieldLabel>
                              <Input
                                type="password"
                                id={field.name}
                                name={field.name}
                                disabled={isSubmitting || register.isPending}
                                value={field.state.value}
                                onBlur={field.handleBlur}
                                onChange={(e) =>
                                  field.handleChange(e.target.value)
                                }
                                placeholder="••••••••"
                                required
                              />
                              {field.state.meta.isTouched &&
                                field.state.meta.errors.length > 0 && (
                                  <FieldError>
                                    {field.state.meta.errors
                                      .map((err) =>
                                        typeof err === "string"
                                          ? err
                                          : ((
                                              err as unknown as {
                                                message?: string;
                                              }
                                            )?.message ?? String(err)),
                                      )
                                      .join(", ")}
                                  </FieldError>
                                )}
                            </Field>
                          )}
                        </form.Field>

                        <form.Field name="isAdmin">
                          {(field) => (
                            <div className="rounded-lg border border-primary/20 bg-primary/5 p-3.5 transition-colors">
                              <div className="flex items-start space-x-3">
                                <Checkbox
                                  id="is-admin-checkbox"
                                  checked={field.state.value}
                                  onCheckedChange={(checked) =>
                                    field.handleChange(Boolean(checked))
                                  }
                                  disabled={isSubmitting || register.isPending}
                                  className="mt-0.5"
                                />
                                <div className="space-y-1">
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <FieldLabel
                                      htmlFor="is-admin-checkbox"
                                      className="cursor-pointer font-medium text-sm text-foreground select-none"
                                    >
                                      Register as Librarian / Administrator
                                    </FieldLabel>
                                    <Badge
                                      variant="secondary"
                                      className="text-[10px] h-4 px-1.5 font-normal text-primary"
                                    >
                                      <Sparkles className="size-2.5 mr-0.5" />
                                      Portfolio Demo
                                    </Badge>
                                  </div>
                                  <p className="text-xs text-muted-foreground leading-relaxed">
                                    Recommended for reviewers! (email/password
                                    registration only). Unlocks book inventory
                                    controls, circulation desk approvals, return
                                    processing, and circulation analytics.
                                  </p>
                                </div>
                              </div>
                            </div>
                          )}
                        </form.Field>

                        <Field>
                          <Button
                            type="submit"
                            disabled={!canSubmit || register.isPending}
                            className="w-full"
                          >
                            {register.isPending ? (
                              <LoaderCircle className="animate-spin size-4 mr-2" />
                            ) : null}
                            Register
                          </Button>
                          <FieldDescription className="text-center mt-2">
                            <span>Already have an account? </span>
                            <Link
                              to={loginRoute.to}
                              className="underline underline-offset-4 hover:text-primary font-medium"
                            >
                              Login
                            </Link>
                          </FieldDescription>
                        </Field>
                      </FieldGroup>
                    </FieldSet>
                  )}
                </form.Subscribe>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
