import type { ButtonHTMLAttributes, ReactNode } from 'react'
import Link from 'next/link'
import { cn } from '@/lib/utils'

const buttonVariants = {
  primary: 'bg-campus-teal text-white hover:bg-campus-teal-dark',
  secondary:
    'border border-campus-border bg-campus-surface text-campus-ink hover:bg-campus-mist',
  ghost: 'text-campus-ink hover:bg-campus-mist',
  danger: 'bg-red-600 text-white hover:bg-red-700',
  light: 'bg-white text-[#0b574f] shadow-sm hover:bg-white/90',
  outline:
    'border border-white/40 bg-white/10 text-white backdrop-blur hover:bg-white/20',
} as const

export type ButtonVariant = keyof typeof buttonVariants

const baseButtonClass =
  'inline-flex min-h-11 items-center justify-center rounded-lg px-4 py-2.5 text-sm font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-teal disabled:cursor-not-allowed disabled:opacity-50'

export const buttonClassName = (
  variant: ButtonVariant = 'primary',
  className?: string
) => cn(baseButtonClass, buttonVariants[variant], className)

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant
  children: ReactNode
}

export const Button = ({
  variant = 'primary',
  className,
  children,
  ...props
}: ButtonProps) => {
  return (
    <button className={buttonClassName(variant, className)} {...props}>
      {children}
    </button>
  )
}

type LinkButtonProps = {
  href: string
  variant?: ButtonVariant
  children: ReactNode
  className?: string
  'aria-label'?: string
}

export const LinkButton = ({
  href,
  variant = 'primary',
  children,
  className,
  'aria-label': ariaLabel,
}: LinkButtonProps) => {
  return (
    <Link
      href={href}
      className={buttonClassName(variant, className)}
      aria-label={ariaLabel}
    >
      {children}
    </Link>
  )
}
