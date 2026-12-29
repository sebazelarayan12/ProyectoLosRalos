import { LoginForm } from '@/features/auth/components/LoginForm'
import { BotonInstalarApp } from '@/components/BotonInstalarApp'
import { FondoPunteado } from '@/components/FondoPunteado'

export function LoginPage() {
  return (
    <FondoPunteado>
      <div className="flex w-full max-w-sm flex-col gap-5 rounded-2xl border bg-card p-7 shadow-sm">
        <div className="flex flex-col items-center gap-2.5 text-center">
          <img src="/icono.png" alt="" className="size-11" />
          <h1 className="font-heading text-lg font-semibold">Legajos Digitales</h1>
          <p className="text-sm font-medium text-muted-foreground">Hospital Los Ralos</p>
          <p className="mt-0.5 text-xs text-muted-foreground">Ingresa con tu cuenta institucional</p>
        </div>
        <LoginForm />
        <BotonInstalarApp />
        <p className="text-center text-[11.5px] text-muted-foreground">Hospital Los Ralos - Tucuman</p>
      </div>
    </FondoPunteado>
  )
}
