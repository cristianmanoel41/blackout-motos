import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'

export default async function DestaquesLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  return <>{children}</>
}
