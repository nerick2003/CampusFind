import type { FormHTMLAttributes, HTMLAttributes, ReactNode } from 'react'
import { cn } from '@/lib/utils'

const surfaceClass =
  'rounded-xl border border-campus-border bg-campus-surface p-4 shadow-sm sm:p-5'

type SurfaceFormProps = {
  as: 'form'
  children: ReactNode
  className?: string
} & FormHTMLAttributes<HTMLFormElement>

type SurfaceBoxProps = {
  as?: 'div' | 'section' | 'aside' | 'article'
  children: ReactNode
  className?: string
} & HTMLAttributes<HTMLElement>

type SurfaceProps = SurfaceFormProps | SurfaceBoxProps

export const Surface = (props: SurfaceProps) => {
  if (props.as === 'form') {
    const { as: _as, children, className, ...formProps } = props
    return (
      <form className={cn(surfaceClass, className)} {...formProps}>
        {children}
      </form>
    )
  }

  const { as = 'div', children, className, ...divProps } = props
  const Tag = as

  return (
    <Tag className={cn(surfaceClass, className)} {...divProps}>
      {children}
    </Tag>
  )
}
