import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { lerObras } from '@/lib/obras'
import { criarZip } from '@/lib/zip'

/**
 * `/fotos/caminhos.zip` — o botão "Baixar fotos" da página da obra (pedido dela:
 * "um botão que exporta as fotos para portfólio"). Todas as fotos da peça, na
 * ordem do site (principal primeiro), no tamanho que o site guarda (1800px).
 * Fica de fora a `escala.jpg`, recortada da prancha dela, que não é foto da peça.
 *
 * Pré-gerado no build. `.zip` no fim, como `.png` nos cartões, faz o middleware
 * de i18n deixar a rota em paz.
 */
export const dynamicParams = false

const fotosDe = (slug: string) => {
  const obra = lerObras().find((o) => o.slug === slug)
  if (!obra) return []
  return [
    ...obra.imagens.filter((i) => i.papel === 'principal'),
    ...obra.imagens.filter((i) => i.papel !== 'principal'),
  ].filter((i) => !i.src.endsWith('escala.jpg'))
}

export function generateStaticParams() {
  return lerObras()
    .filter((o) => fotosDe(o.slug).length > 0)
    .map((o) => ({ arquivo: `${o.slug}.zip` }))
}

export async function GET(_: Request, { params }: { params: Promise<{ arquivo: string }> }) {
  const { arquivo } = await params
  const slug = arquivo.replace(/\.zip$/, '')
  const fotos = fotosDe(slug)
  if (fotos.length === 0) return new Response('Not found', { status: 404 })

  const zip = criarZip(
    fotos.map((f, i) => ({
      nome: `gabriela-seleme-${slug}-${String(i + 1).padStart(2, '0')}.jpg`,
      dados: new Uint8Array(readFileSync(join(process.cwd(), 'public', f.src))),
    })),
  )
  return new Response(Buffer.from(zip), {
    headers: {
      'Content-Type': 'application/zip',
      'Content-Disposition': `attachment; filename="gabriela-seleme-${slug}-fotos.zip"`,
    },
  })
}
