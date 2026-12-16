import PageHeader from "../components/layout/PageHeader"
import Breadcrumbs from "../components/layout/Breadcrumbs"
import { staticPages } from "../data/staticPages"

export default function StaticPage({ pageKey }) {
  const page = staticPages[pageKey]

  if (!page) return null

  return (
    <div>
      <PageHeader
        title={page.title}
        breadcrumbs={
          <Breadcrumbs
            items={[
              { label: "Home", to: "/" },
              { label: page.title },
            ]}
          />
        }
      />

      <div className="py-10 lg:py-16">
        <div className="container-x max-w-[840px]">
          <p className="font-jost text-[15px] lg:text-[16px] text-darkgray leading-relaxed mb-10">
            {page.intro}
          </p>

          <div className="space-y-8">
            {page.sections.map((section) => (
              <div key={section.heading} className="border-b border-hairline pb-8">
                <h2 className="font-volkhov text-[19px] lg:text-[21px] font-bold text-primary dark:text-white mb-3">
                  {section.heading}
                </h2>
                <p className="font-jost text-[14px] lg:text-[15px] text-darkgray leading-relaxed">
                  {section.body}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}