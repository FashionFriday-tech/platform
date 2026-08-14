import { Skeleton } from '@/components/ui/skeleton';

export default function ShopLoading() {
  return (
    <div className="bg-background text-foreground flex min-h-screen w-full flex-col pt-4 pb-16 lg:pt-24">
      <div className="mx-auto w-full max-w-screen-2xl px-4 md:px-8 xl:px-10 2xl:px-14">
        <Skeleton className="mb-6 h-40 w-full rounded-3xl md:h-64" />
        <div className="mb-4 flex items-center justify-between">
          <Skeleton className="h-6 w-36 rounded-md" />
          <Skeleton className="h-5 w-24 rounded-md" />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
          {Array.from({ length: 10 }).map((_, i) => (
            <div key={i} className="flex flex-col gap-3">
              <Skeleton className="aspect-[3/4] w-full rounded-xl lg:rounded-2xl" />
              <div className="flex flex-col gap-1.5 px-1">
                <Skeleton className="h-3.5 w-1/3 rounded-sm" />
                <Skeleton className="h-4 w-4/5 rounded-sm" />
                <Skeleton className="h-4 w-16 rounded-sm" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
