/* eslint-disable @next/next/no-img-element */
import { cn } from "@/lib/utils";

export type ToothFill = "none" | "active" | "done";

type Props = {
  tooth: string;
  fill?: ToothFill;
  className?: string;
};

const FILL_COLOR: Record<Exclude<ToothFill, "none">, string> = {
  active: "#dc2626",
  done: "#1d4ed8",
};

/**
 * Recorte do odontograma de referência. Cada arquivo em public/teeth
 * é um dente da imagem, com o fundo branco removido.
 */
export function ToothIllustration({ tooth, fill = "none", className }: Props) {
  const src = `/teeth/${tooth}.png`;

  return (
    <span className={cn("relative inline-block max-w-full leading-none", className)}>
      <img
        src={src}
        alt=""
        draggable={false}
        className={cn(
          "block h-auto max-h-[4.75rem] w-auto max-w-full select-none",
          fill !== "none" && "opacity-0"
        )}
      />
      {fill !== "none" && (
        <span
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundColor: FILL_COLOR[fill],
            WebkitMaskImage: `url(${src})`,
            maskImage: `url(${src})`,
            WebkitMaskSize: "contain",
            maskSize: "contain",
            WebkitMaskRepeat: "no-repeat",
            maskRepeat: "no-repeat",
            WebkitMaskPosition: "center",
            maskPosition: "center",
          }}
        />
      )}
    </span>
  );
}
