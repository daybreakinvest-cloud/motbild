import { createFileRoute, Outlet } from "@tanstack/react-router";

export const Route = createFileRoute("/studion")({
  component: StudionLayout,
});

function StudionLayout() {
  return <Outlet />;
}
