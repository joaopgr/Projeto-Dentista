import { cn } from "@/lib/utils";
import { BRAND } from "@/lib/branding";

type BrandLogoProps = {
  variant?: "hero" | "sidebar" | "header" | "portal";
  showTagline?: boolean;
  className?: string;
};

function BrandMark({
  size = "md",
  light = false,
}: {
  size?: "sm" | "md" | "lg";
  light?: boolean;
}) {
  const sizes = {
    sm: "h-8 w-8 text-xs",
    md: "h-9 w-9 text-sm",
    lg: "h-12 w-12 text-base",
  };

  return (
    <div
      className={cn(
        "flex shrink-0 items-center justify-center rounded-sm font-serif font-medium tracking-tight",
        sizes[size],
        light
          ? "border border-white/30 text-white"
          : "bg-teal-900 text-white"
      )}
      aria-hidden
    >
      {BRAND.initials}
    </div>
  );
}

export function BrandLogo({
  variant = "header",
  showTagline = true,
  className,
}: BrandLogoProps) {
  if (variant === "hero") {
    return (
      <div className={cn("text-left", className)}>
        <BrandMark size="lg" light />
        <h1 className="mt-6 font-serif text-4xl font-medium leading-tight tracking-tight text-white">
          {BRAND.name}
        </h1>
        {showTagline && (
          <p className="mt-3 text-sm text-teal-100/80">{BRAND.tagline}</p>
        )}
      </div>
    );
  }

  const isSidebar = variant === "sidebar";

  return (
    <div className={cn("flex min-w-0 items-center gap-3", className)}>
      <BrandMark size={variant === "header" ? "sm" : "md"} light={isSidebar} />
      <div className="min-w-0">
        <p
          className={cn(
            "truncate font-serif text-lg font-medium leading-tight",
            isSidebar ? "text-white" : "text-slate-900"
          )}
        >
          {variant === "header" ? BRAND.shortName : BRAND.name}
        </p>
        {showTagline && (
          <p
            className={cn(
              "truncate text-xs",
              isSidebar ? "text-teal-100/70" : "text-slate-500"
            )}
          >
            {variant === "portal" ? "Área do paciente" : BRAND.tagline}
          </p>
        )}
      </div>
    </div>
  );
}
