import { Suspense } from "react";

import { ResourceList } from "@/components/resource/ResourceList";
import { PageLoader } from "@/components/shell/PageLoader";

export const metadata = { title: "Saved links" };

export default function BookmarksPage() {
  return (
    <Suspense fallback={<PageLoader label="Loading…" />}>
      <ResourceList
        kind="bookmark"
        title="Bookmarks"
        emptyDescription="Save links you want to revisit. Add a URL and context."
      />
    </Suspense>
  );
}