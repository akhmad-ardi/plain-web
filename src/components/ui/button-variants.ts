import { cva } from "class-variance-authority";

export const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center border font-medium whitespace-nowrap transition-colors select-none cursor-pointer disabled:pointer-events-none disabled:cursor-not-allowed [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        primary:
          "border-transparent bg-accent text-accent-ink hover:opacity-90 disabled:opacity-40",
        default:
          "border-transparent bg-accent text-accent-ink hover:opacity-90 disabled:opacity-40",
        ghost:
          "border-line bg-transparent text-muted hover:border-muted hover:text-ink disabled:opacity-40",
        outline:
          "border-line bg-transparent text-muted hover:border-muted hover:text-ink disabled:opacity-40",
        icon:
          "border-transparent bg-transparent text-muted hover:bg-line hover:text-ink disabled:opacity-25",
        destructive:
          "border-transparent bg-pri-high text-accent-ink hover:opacity-90 disabled:opacity-40",
        link:
          "border-transparent bg-transparent text-accent underline-offset-4 hover:underline disabled:opacity-40",
      },
      size: {
        default: "h-10 gap-1.5 rounded-ctl px-3.5 text-[15px] leading-[1.4]",
        sm: "h-9 gap-1.5 rounded-ctl px-3 text-[14px] leading-[1.4]",
        icon: "size-10 rounded-btn-sm md:size-7",
        "icon-sm": "size-7 rounded-btn-sm",
        "icon-touch": "size-10 rounded-btn-sm",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "default",
    },
  },
);
