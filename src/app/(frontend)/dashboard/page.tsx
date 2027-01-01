import { redirect } from 'next/navigation'
import { auth } from '@/lib/app-auth'
import Workspace from '../Workspace'
export default async function Dashboard() {
  const active = await auth.session()
  if (!active) redirect('/login')
  const { payload, user } = active
  const { docs } = await payload.find({
    collection: 'purchases',
    user,
    overrideAccess: false,
    where: { owner: { equals: user.id } },
    sort: '-createdAt',
    pagination: false,
    depth: 0,
    select: { product: true, quantity: true, paise: true, status: true, createdAt: true },
  })
  return <Workspace name={user.name} initial={docs} />
}
