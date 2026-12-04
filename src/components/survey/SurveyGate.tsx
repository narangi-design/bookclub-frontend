import { Outlet } from 'react-router-dom'
import { useSurveyMeta } from '@/hooks'
import NotFound from '@/components/layout/NotFound'
import stone from '@/assets/mascot/stone.webp'

/**
 * Wraps /survey and everything under it: until the bot's /survey_start opens
 * this year's survey (meta.opened_at), Клубный камень says it's coming
 * instead. Nothing renders while the meta loads, so the stub never flashes
 * for an open survey.
 */
export default function SurveyGate() {
  const { data: meta, isPending } = useSurveyMeta()
  if (isPending) return null
  if (!meta?.opened_at) {
    return (
      <NotFound
        line="Премия «Книга года» скоро откроется. Я сообщу в чате клуба!"
        image={stone}
        alt="Клубный камень"
      />
    )
  }
  return <Outlet />
}
