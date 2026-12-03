import { useParams } from 'react-router-dom'
import { LargeTitle } from '../ui'

export interface PlaceholderScreenProps {
  title: string
}

export function PlaceholderScreen({ title }: PlaceholderScreenProps) {
  const params = useParams()
  const suffix = Object.values(params).filter(Boolean).join(' · ')

  return (
    <main className="flex-1 flex flex-col">
      <LargeTitle title={suffix ? `${title} · ${suffix}` : title} />
    </main>
  )
}
