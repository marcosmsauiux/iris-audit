import { redirect } from 'next/navigation'

// A gestão de URLs foi centralizada no hub de Sites (aba "URLs & parâmetros").
// Mantemos esta rota apenas como redirecionamento para não quebrar links antigos.
export default async function AdminUrlsRedirect({ params }: { params: Promise<{ siteId: string }> }) {
  const { siteId } = await params
  redirect(`/sites/${siteId}?tab=urls`)
}
