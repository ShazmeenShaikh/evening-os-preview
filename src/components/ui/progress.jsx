import { cn } from "@/lib/utils";

export function Progress({ className, value = 0, ...props }) {
  return (
    <div className={cn("relative h-4 w-full overflow-hidden rounded-full bg-slate-100", className)} {...props}>
      <div
        className="h-full w-full flex-1 rounded-full bg-gradient-to-r from-teal-500 to-cyan-500 transition-all"
        style={{ transform: `translateX(-${100 - Math.max(0, Math.min(100, value))}%)` }}
      />
    </div>
  );
}
