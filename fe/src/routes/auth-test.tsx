// INFO: [Scratch / Blueprint] Sandbox route for testing Auth.js sign-in/out button states.
// Not linked in any production navigation; kept as reference for testing OAuth buttons.
import { signIn, signOut, useSession } from "@hono/auth-js/react";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/auth-test")({
  component: RouteComponent,
});

function RouteComponent() {
  const { data: session, status } = useSession();

  if (status === "loading") {
    return <button disabled>Loading...</button>;
  }

  if (session) {
    return (
      <div>
        <span>Signed in as {session.user?.name}</span>
        <button onClick={() => signOut()}>Sign out</button>
      </div>
    );
  }

  // Pass a provider ID (e.g., 'github', 'google') or call signIn() with no arguments for the default sign-in page
  return <button onClick={() => signIn("google")}>Sign in with Google</button>;
}
