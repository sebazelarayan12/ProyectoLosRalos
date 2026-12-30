export type RequisitoPassword = { texto: string; cumple: (password: string) => boolean }

/** Las mismas reglas que valida la API en CambiarPasswordRequest. */
export const REQUISITOS_PASSWORD: RequisitoPassword[] = [
  { texto: 'Minimo 8 caracteres', cumple: (p) => p.length >= 8 },
  { texto: 'Una letra mayuscula', cumple: (p) => /[A-Z]/.test(p) },
  { texto: 'Una letra minuscula', cumple: (p) => /[a-z]/.test(p) },
  { texto: 'Un numero', cumple: (p) => /[0-9]/.test(p) },
]

export function cumpleRequisitos(password: string): boolean {
  return REQUISITOS_PASSWORD.every((requisito) => requisito.cumple(password))
}
