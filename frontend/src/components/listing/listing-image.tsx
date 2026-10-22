import Image, { type ImageProps } from "next/image";
import { Home } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Listing photos crop to 16:10 with 12px corners. Photos come from the CDN in
 * production; mock-mode SVGs and uploads skip the optimiser.
 */
export function ListingImage({ src, alt, className, ...props }: Omit<ImageProps, "src"> & { src?: string }) {
  if (!src) {
    return (
      <div className={cn("flex items-center justify-center bg-muted text-muted-foreground", className)} role="img" aria-label={alt}>
        <Home className="size-10" strokeWidth={1.5} aria-hidden />
      </div>
    );
  }
  const unoptimized = src.endsWith(".svg") || src.startsWith("/api/mock") || src.startsWith("blob:");
  return <Image src={src} alt={alt} unoptimized={unoptimized} className={cn("object-cover", className)} {...props} />;
}
