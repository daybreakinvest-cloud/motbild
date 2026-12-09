import { createFileRoute, Outlet } from "@tanstack/react-router";

export const Route = createFileRoute("/en/studio")({
  component: EnglishStudioLayout,
});

function EnglishStudioLayout() {
  return <Outlet />;
}
