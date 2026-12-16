import { Link } from "react-router-dom"

export default function Breadcrumbs({ items }) {
  return (
    <nav className="font-jost text-[13px] text-darkgray flex items-center gap-1.5">
      {items.map((item, i) => (
        <span key={i} className="flex items-center gap-1.5">
          {i > 0 && <span className="text-mediumgray">/</span>}
          {item.to ? (
            <Link to={item.to} className="hover:text-primary dark:text-white transition-colors">
              {item.label}
            </Link>
          ) : (
            <span className="text-primary dark:text-white font-medium">{item.label}</span>
          )}
        </span>
      ))}
    </nav>
  )
}