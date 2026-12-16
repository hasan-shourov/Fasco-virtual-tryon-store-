import { useState } from "react"
import { Link, useLocation, useNavigate } from "react-router-dom"
import AuthLayout from "../components/auth/AuthLayout"
import { useAuth } from "../context/AuthContext"
import { apiFetch } from "../lib/api"

export default function VerifyEmail() {
  const navigate = useNavigate()
  const location = useLocation()
  const { user, loading, refreshUser, sendVerificationEmail } = useAuth()
  const [error, setError] = useState("")
  const [message, setMessage] = useState("")
  const [apiResult, setApiResult] = useState("")
  const [busy, setBusy] = useState(false)
  const returnTo = location.state?.from || "/"

  const email = user?.email || location.state?.email || "your email address"

  async function handleResend() {
    setError("")
    setMessage("")

    if (!user) {
      setError("Sign in again to resend the verification email.")
      return
    }

    setBusy(true)
    try {
      await sendVerificationEmail(user)
      setMessage(`A new verification email was sent to ${email}.`)
    } catch (error) {
      setError(error.message || "Could not resend the verification email.")
    } finally {
      setBusy(false)
    }
  }

  async function handleVerified() {
    setError("")
    setMessage("")
    setApiResult("")
    setBusy(true)

    try {
      const refreshedUser = await refreshUser()
      if (!refreshedUser) {
        setError("Your session expired. Please sign in again.")
        return
      }

      if (refreshedUser.emailVerified) {
        navigate(returnTo)
        return
      }

      setError("We still can't confirm your verification. Open the Firebase link, then try again.")
    } catch (error) {
      setError(error.message || "Could not refresh your account right now.")
    } finally {
      setBusy(false)
    }
  }

  async function handleApiTest() {
    setError("")
    setApiResult("")
    setBusy(true)

    try {
      const data = await apiFetch("/api/verified")
      setApiResult(data.message)
    } catch (error) {
      setError(error.message)
    } finally {
      setBusy(false)
    }
  }

  if (loading) {
    return (
      <AuthLayout title="Verify Your Email">
        <p className="text-center font-jost text-[14px] text-mediumgray">Loading your account...</p>
      </AuthLayout>
    )
  }

  if (!user) {
    return (
      <AuthLayout
        title="Verify Your Email"
        subtitle="Sign in to resend your verification email or continue after verifying."
      >
        <p className="text-center font-jost text-[13px] text-darkgray">
          <Link to="/signin" state={{ from: returnTo }} className="text-primary dark:text-white font-semibold underline underline-offset-2">
            Back to Sign In
          </Link>
        </p>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout
      title="Verify Your Email"
      subtitle={`We sent a verification link to ${email}. Open it, then come back here.`}
    >
      <div className="space-y-3">
        <button
          type="button"
          onClick={handleResend}
          disabled={busy}
          className="w-full btn-dark py-3.5 rounded-md text-[14px] font-poppins font-medium disabled:opacity-60 disabled:cursor-not-allowed"
        >
          Resend email
        </button>
        <button
          type="button"
          onClick={handleVerified}
          disabled={busy}
          className="w-full flex items-center justify-center gap-3 border border-darkgray/25 rounded-md py-3 font-poppins text-[13px] font-medium text-darkgray hover:bg-lightgray transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
        >
          I've verified my email
        </button>
      </div>

      {message && (
        <p className="font-jost text-[13px] text-green-700 dark:text-green-400 mt-4 text-center" role="status">
          {message}
        </p>
      )}
      {error && (
        <p className="font-jost text-[13px] text-accent mt-4 text-center" role="alert">
          {error}
        </p>
      )}

      <div className="mt-8 border-t border-darkgray/15 pt-6 text-center">
        <button
          type="button"
          onClick={handleApiTest}
          disabled={busy}
          className="font-jost text-[13px] text-mediumgray underline underline-offset-2 hover:text-darkgray transition-colors disabled:opacity-60"
        >
          Test verified endpoint
        </button>
        {apiResult && (
          <p className="font-jost text-[12px] text-green-700 dark:text-green-400 mt-2" role="status">
            {apiResult}
          </p>
        )}
      </div>

      <p className="text-center font-jost text-[13px] text-darkgray mt-6">
        Want to leave?{" "}
        <button
          type="button"
          onClick={() => {
            setError("")
            setMessage("")
            setApiResult("")
            navigate(returnTo)
          }}
          className="text-primary dark:text-white font-semibold underline underline-offset-2 cursor-pointer"
        >
          Continue shopping
        </button>
      </p>
    </AuthLayout>
  )
}
