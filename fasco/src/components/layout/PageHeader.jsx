export default function PageHeader({ title, breadcrumbs }) {
  return (
    <div className="bg-lightgray py-10 lg:py-14">
      <div className="container-x">
        <h1 className="font-volkhov text-[34px] lg:text-[44px] font-bold text-primary dark:text-white mb-3">
          {title}
        </h1>
        {breadcrumbs}
      </div>
    </div>
  )
}