import { SiteNavSkeleton } from "@/components/NavigationHeader";
import { Skeleton, SkeletonFrame, SkeletonPage, SkeletonText } from "@/components/Skeleton";
import { ABOUT_OUTLINE } from "./AboutGuide";

// Shaped like the About page: the header, then the guide sections beside the outline menu.
export default function AboutLoading() {
  return (
    <>
      <SiteNavSkeleton pathname="/about" />
      <SkeletonPage label="Loading the About guide…">
        <header>
          <Skeleton className="mb-2 h-3 w-52" />
          <Skeleton className="h-[var(--fs-display)] w-96 max-w-full" />
          <div className="mt-[14px] border-t border-rule" />
          <SkeletonText lines={3} className="mt-4 max-w-3xl" />
        </header>

        <div className="aboutLayout mt-10">
          <div className="aboutContent min-w-0 space-y-14">
            <div>
              <div className="flex items-baseline gap-3 border-b border-rule pb-2.5">
                <Skeleton className="h-3 w-5" />
                <Skeleton className="h-[var(--fs-section)] w-64 max-w-full" />
              </div>
              <SkeletonText lines={2} className="mt-3.5 max-w-3xl" />
              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                {Array.from({ length: 4 }, (_, index) => (
                  <SkeletonFrame key={index} className="flex flex-col gap-2.5">
                    <Skeleton className="h-2.5 w-28" />
                    <Skeleton className="h-4 w-32 max-w-full" />
                    <SkeletonText lines={2} />
                    <span className="my-2 border-t border-rule" />
                    <Skeleton className="h-3 w-20" />
                    <SkeletonText lines={2} />
                  </SkeletonFrame>
                ))}
              </div>
            </div>

            {[3, 4].map((subs, index) => (
              <div key={index}>
                <div className="flex items-baseline gap-3 border-b border-rule pb-2.5">
                  <Skeleton className="h-3 w-5" />
                  <Skeleton className="h-[var(--fs-section)] w-72 max-w-full" />
                </div>
                <SkeletonText lines={2} className="mt-3.5 max-w-3xl" />
                <div className="mt-6 space-y-7">
                  {Array.from({ length: subs }, (_, sub) => (
                    <div key={sub}>
                      <Skeleton className="mb-2 h-4 w-44 max-w-full" />
                      <SkeletonText lines={3} />
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <aside className="aboutAside">
            <SkeletonFrame className="bg-transparent p-4">
              <Skeleton className="mb-3 h-2.5 w-24" />
              <div className="flex flex-col gap-3.5">
                {ABOUT_OUTLINE.map((group) => (
                  <div key={group.id}>
                    <Skeleton className="h-3.5 w-32 max-w-full" />
                    {group.items.length > 0 && (
                      <div className="mt-1 ml-[11px] flex flex-col gap-1 border-l border-rule-soft pl-3">
                        {group.items.map((item) => (
                          <Skeleton key={item.id} className="h-3 w-28 max-w-full" />
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </SkeletonFrame>
          </aside>
        </div>
      </SkeletonPage>
    </>
  );
}
