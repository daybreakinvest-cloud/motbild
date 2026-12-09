import { createFileRoute, Outlet } from "@tanstack/react-router";

export const Route = createFileRoute("/en/needleeye")({
  component: EnglishNeedleeyeLayout,
});

function EnglishNeedleeyeLayout() {
  return <Outlet />;
}
