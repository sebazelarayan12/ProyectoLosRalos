import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'

type SeccionAcordeonProps = {
  value: string
  icon: LucideIcon
  titulo: string
  subtitulo: string
  /** Se muestra al lado del titulo, ej: el estado de la seccion en el formulario. */
  extra?: ReactNode
  children: ReactNode
}

/** Seccion desplegable del legajo, igual en el perfil y en el formulario. Va dentro de un Accordion. */
export function SeccionAcordeon({ value, icon: Icon, titulo, subtitulo, extra, children }: SeccionAcordeonProps) {
  return (
    <AccordionItem value={value} className="rounded-xl border bg-card px-4">
      <AccordionTrigger className="py-4 hover:no-underline">
        <span className="flex min-w-0 flex-1 items-center gap-3">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-[9px] bg-accent text-accent-foreground">
            <Icon className="size-[17px]" />
          </span>
          <span className="flex min-w-0 flex-col gap-0.5 text-left">
            <span className="font-heading text-[15px] font-semibold leading-none">{titulo}</span>
            <span className="text-xs font-normal text-muted-foreground">{subtitulo}</span>
          </span>
        </span>
        {extra}
      </AccordionTrigger>
      <AccordionContent className="pb-4">{children}</AccordionContent>
    </AccordionItem>
  )
}
