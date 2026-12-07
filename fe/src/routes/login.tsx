import { signIn, useSession } from "@hono/auth-js/react";
import { useForm } from "@tanstack/react-form";
import { useMutation } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, BookOpen, LoaderCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { z } from "zod";
import { Button } from "#/components/ui/button.tsx";
import { ThemeToggle } from "#/components/theme-toggle.tsx";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "#/components/ui/card.tsx";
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
import { Route as homeRoute } from "#/routes/index.tsx";
import { Route as dashboardRoute } from "#/routes/_auth/dashboard/index.tsx";
import { Route as registerRoute } from "#/routes/register.tsx";

export const Route = createFileRoute("/login")({
  component: RouteComponent,
});

const loginSchema = z.object({
  usernameOrEmail: z.string().min(1, "Username or email is required"),
  password: z.string().min(1, "Password is required"),
});

function RouteComponent() {
  const navigate = useNavigate();
  const { status } = useSession();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (status === "authenticated") {
      navigate({ to: dashboardRoute.to, replace: true });
    }
  }, [status, navigate]);

  const login = useMutation({
    mutationFn: async (loginInfo: z.infer<typeof loginSchema>) => {
      setErrorMessage(null);
      const parsed = loginSchema.parse(loginInfo);
      const res = await signIn("credentials", {
        usernameOrEmail: parsed.usernameOrEmail,
        password: parsed.password,
        redirect: false,
        callbackUrl: dashboardRoute.to,
      });

      if (res?.error) {
        throw new Error("Invalid username/email or password");
      }

      return res;
    },
    onSuccess: () => {
      toast.add({
        type: "success",
        description: "Logged in successfully",
      });

      setTimeout(() => {
        navigate({ to: dashboardRoute.to });
      }, 300);
    },
    onError: (err: Error) => {
      setErrorMessage(err.message || "Failed to sign in");
      toast.add({
        type: "error",
        description: err.message || "Failed to sign in",
      });
    },
  });

  const form = useForm({
    defaultValues: {
      usernameOrEmail: "",
      password: "",
    },
    onSubmit: async ({ value }) => {
      await login.mutateAsync(value);
    },
  });

  const handleGoogleLoginClick = () => {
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
              <CardTitle className="text-xl">Welcome back</CardTitle>
              <CardDescription>
                Sign in to your Simple Library account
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
                            disabled={isSubmitting || login.isPending}
                            onClick={handleGoogleLoginClick}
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
                            Login with Google
                          </Button>
                        </Field>
                        <FieldSeparator className="*:data-[slot=field-separator-content]:bg-card">
                          Or continue with
                        </FieldSeparator>

                        {errorMessage && (
                          <FieldError>{errorMessage}</FieldError>
                        )}

                        <form.Field
                          name="usernameOrEmail"
                          validators={{
                            onBlur: ({ value }) =>
                              !value
                                ? "Username or email is required"
                                : undefined,
                          }}
                        >
                          {(field) => (
                            <Field>
                              <FieldLabel htmlFor={field.name}>
                                Username or Email
                              </FieldLabel>
                              <Input
                                type="text"
                                id={field.name}
                                name={field.name}
                                disabled={isSubmitting || login.isPending}
                                value={field.state.value}
                                onBlur={field.handleBlur}
                                onChange={(e) =>
                                  field.handleChange(e.target.value)
                                }
                                placeholder="name or name@example.com"
                                required
                              />
                              {field.state.meta.isTouched &&
                                field.state.meta.errors.length > 0 && (
                                  <FieldError>
                                    {field.state.meta.errors.join(", ")}
                                  </FieldError>
                                )}
                            </Field>
                          )}
                        </form.Field>

                        <form.Field
                          name="password"
                          validators={{
                            onBlur: ({ value }) =>
                              !value ? "Password is required" : undefined,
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
                                disabled={isSubmitting || login.isPending}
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
                                    {field.state.meta.errors.join(", ")}
                                  </FieldError>
                                )}
                            </Field>
                          )}
                        </form.Field>

                        <Field>
                          <Button
                            type="submit"
                            disabled={!canSubmit || login.isPending}
                            className="w-full"
                          >
                            {login.isPending ? (
                              <LoaderCircle className="animate-spin size-4 mr-2" />
                            ) : null}
                            Login
                          </Button>
                          <FieldDescription className="text-center mt-2">
                            <span>Don&apos;t have an account? </span>
                            <Link
                              to={registerRoute.to}
                              className="underline underline-offset-4 hover:text-primary font-medium"
                            >
                              Register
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
