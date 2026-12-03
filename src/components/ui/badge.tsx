import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"
import { Slot } from "radix-ui"

const badgeVariants = cva(
  "group/badge inline-flex h-5 w-fit shrink-0 items-center justify-center gap-1 overflow-hidden rounded-4xl border border-transparent px-2.5 py-0.5 text-[11px] font-semibold tracking-tight whitespace-nowrap transition-all focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 [&>svg]:pointer-events-none [&>svg]:size-3!",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground [a]:hover:bg-primary/80",
        dark: "bg-ink text-white",
        sun: "border-sun/35 bg-sun-tint text-sun-ink",
        leaf: "border-leaf/25 bg-leaf-tint text-leaf",
        ocean: "border-ocean/20 bg-ocean-tint text-ocean",
        brick: "border-brick/20 bg-brick-tint text-brick",
        neutral: "border-line bg-sand text-ink-3",
        secondary:
          "bg-secondary text-secondary-foreground [a]:hover:bg-secondary/80",
        destructive:
          "bg-destructive/10 text-destructive focus-visible:ring-destructive/20 dark:bg-destructive/20 dark:focus-visible:ring-destructive/40 [a]:hover:bg-destructive/20",
        outline:
          "border-border text-foreground [a]:hover:bg-muted [a]:hover:text-muted-foreground",
        ghost:
          "hover:bg-muted hover:text-muted-foreground dark:hover:bg-muted/50",
        link: "text-primary underline-offset-4 hover:underline",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

type Tone = "neutral" | "brick" | "sun" | "leaf" | "ocean";

function Badge({
  className,
  variant,
  tone,
  asChild = false,
  ...props
}: React.ComponentProps<"span"> &
  VariantProps<typeof badgeVariants> & { asChild?: boolean; tone?: Tone }) {
  const Comp = asChild ? Slot.Root : "span"
  const finalVariant = variant ?? (tone ? (tone as NonNullable<VariantProps<typeof badgeVariants>["variant"]>) : "default");

  return (
    <Comp
      data-slot="badge"
      data-variant={finalVariant}
      className={cn(badgeVariants({ variant: finalVariant }), className)}
      {...props}
    />
  )
}

export { Badge, badgeVariants }
