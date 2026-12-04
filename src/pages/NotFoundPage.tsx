import { usePageTitle } from '@/hooks'
import NotFound from '@/components/layout/NotFound'

/** Any address the router doesn't know */
export default function NotFoundPage() {
  usePageTitle('Страница не найдена')
  return <NotFound line="Я такой страницы не видел. А я тут всё видел." />
}
