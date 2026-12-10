import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cn } from "@/lib/utils"
import { Loader2 } from "lucide-react"
import { GlassSlot } from "@/components/glass"

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'default' | 'secondary' | 'outline' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg' | 'icon';
  isLoading?: boolean;
  asChild?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'default', size = 'md', isLoading, children, disabled, asChild = false, ...props }, ref) => {
    const variants = {
      default: "bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm",
      secondary: "bg-secondary text-secondary-foreground hover:bg-secondary/90",
      outline: "border border-input bg-transparent hover:bg-accent hover:text-accent-foreground",
      ghost: "hover:bg-accent hover:text-accent-foreground",
      danger: "bg-destructive text-destructive-foreground hover:bg-destructive/90 shadow-sm",
    }
    const sizes = {
      sm: "h-9 px-4 text-xs rounded-lg",
      md: "h-12 px-6 py-2 text-sm font-semibold rounded-xl",
      lg: "min-h-12 px-6 py-3 text-sm font-semibold rounded-xl",
      icon: "h-12 w-12 justify-center rounded-xl",
    }
    const Component = asChild ? Slot : "button"
    // Liquid Glass: gelbe Knöpfe als getöntes Glas, alle anderen als klares Glas (nachgeladen).
    const glass = <GlassSlot kind={variant === "default" || variant === "danger" ? "tinted" : "button"} />
    const content = asChild && React.isValidElement<{ children?: React.ReactNode }>(children)
      ? React.cloneElement(children, undefined, glass, children.props.children)
      : <>{glass}{isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}{children}</>

    return (
      <Component
        ref={ref}
        disabled={asChild ? undefined : isLoading || disabled}
        aria-disabled={asChild && (isLoading || disabled) ? true : undefined}
        className={cn(
          "glass-press relative isolate inline-flex items-center justify-center text-center leading-snug transition-[background-color,color,border-color,transform] duration-200 motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 motion-safe:active:scale-[0.98]",
          variant !== "default" && variant !== "danger" && "glass-on-dark",
          variants[variant],
          sizes[size],
          className
        )}
        data-glass-host=""
        {...props}
      >
        {content}
      </Component>
    )
  }
)
Button.displayName = "Button"

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          "flex h-12 w-full rounded-xl border border-input bg-background px-4 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20 disabled:cursor-not-allowed disabled:opacity-50 transition-shadow",
          className
        )}
        ref={ref}
        {...props}
      />
    )
  }
)
Input.displayName = "Input"

export const Label = React.forwardRef<HTMLLabelElement, React.LabelHTMLAttributes<HTMLLabelElement>>(
  ({ className, ...props }, ref) => (
    <label
      ref={ref}
      className={cn("text-sm font-semibold leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 text-foreground", className)}
      {...props}
    />
  )
)
Label.displayName = "Label"

export function Card({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-border bg-card text-card-foreground shadow-xl shadow-black/5 overflow-hidden",
        className
      )}
      {...props}
    />
  )
}

export function Badge({ children, variant = 'default', className }: { children: React.ReactNode, variant?: 'default'|'success'|'warning'|'danger'|'neutral', className?: string }) {
  const variants = {
    default: "bg-primary text-primary-foreground",
    success: "bg-green-500/15 text-green-700 dark:text-green-400 border border-green-500/20",
    warning: "bg-yellow-500/15 text-yellow-700 dark:text-yellow-400 border border-yellow-500/20",
    danger: "bg-destructive/15 text-destructive border border-destructive/20",
    neutral: "bg-muted text-muted-foreground border border-border",
  }
  return (
    <span className={cn("inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold transition-colors", variants[variant], className)}>
      {children}
    </span>
  )
}
