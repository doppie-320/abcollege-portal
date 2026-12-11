import { HOME_ADMIN_NAV_LINKS, SiteNavSkeleton } from "@/components/NavigationHeader";
import {
  SkeletonFrame,
  SkeletonPage,
  SkeletonPageHeader,
  SkeletonPanelHeader,
  SkeletonPeopleRows,
  SkeletonStatStrip,
} from "@/components/Skeleton";

// Shaped like the fines page: the totals over the list of fines.
export default function AdminFinesLoading() {
  return (
    <>
      <SiteNavSkeleton pathname="/admin/fines" links={HOME_ADMIN_NAV_LINKS} />
      <SkeletonPage label="Loading fines…">
        <SkeletonPageHeader back title="w-48" />

        <SkeletonFrame className="p-0">
          <SkeletonStatStrip count={3} columns="grid-cols-1 sm:grid-cols-3" />
        </SkeletonFrame>

        <SkeletonFrame className="mt-6 p-0">
          <SkeletonPanelHeader />
          <SkeletonPeopleRows count={8} />
        </SkeletonFrame>
      </SkeletonPage>
    </>
  );
}
