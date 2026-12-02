import { getPayload } from 'payload'
import config from '@/payload.config'

export default async function HomePage() {
  const payloadConfig = await config
  const payload = await getPayload({ config: payloadConfig })

  const pages = await payload.find({
    collection: 'pages',
    draft: true,
    limit: 10,
    overrideAccess: true,
  })

  return (
    <main>
      <h1>Change Agent CMS Site</h1>
      <p>
        Admin: <a href={payloadConfig.routes.admin}>open dashboard</a>
      </p>
      <h2>Pages ({pages.totalDocs})</h2>
      <ul>
        {pages.docs.map((page) => (
          <li key={page.id}>
            {page.title}
            {page.slug ? ` — /${page.slug}` : ''}
          </li>
        ))}
      </ul>
    </main>
  )
}
