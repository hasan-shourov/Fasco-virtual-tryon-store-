import { AlertCircle, Loader2, PackageOpen } from "lucide-react"

export function LoadingState({ label = "Loading products..." }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <Loader2 size={28} className="animate-spin text-mediumgray" />
      <p className="font-jost text-[14px] text-mediumgray mt-3">{label}</p>
    </div>
  )
}

export function ErrorState({
  message = "We could not load the products.",
  onRetry,
  retryLabel = "Try again",
}) {
  return (
    <div
      className="flex flex-col items-center justify-center py-16 text-center"
      role="alert"
    >
      <AlertCircle size={28} className="text-accent" />
      <p className="font-jost text-[14px] text-darkgray mt-3 max-w-md">
        {message}
      </p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="btn-outline mt-5 px-8 py-2.5 rounded text-[13px] font-poppins font-medium"
        >
          {retryLabel}
        </button>
      )}
    </div>
  )
}

export function EmptyState({ title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <PackageOpen size={30} className="text-mediumgray" />
      <h3 className="font-volkhov text-[20px] font-bold text-primary dark:text-white mt-3">
        {title}
      </h3>
      {description && (
        <p className="font-jost text-[14px] text-mediumgray mt-2 max-w-md">
          {description}
        </p>
      )}
      {action}
    </div>
  )
}
