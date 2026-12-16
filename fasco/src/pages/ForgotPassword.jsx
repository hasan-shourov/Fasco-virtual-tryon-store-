import { useState } from "react"
import { Link } from "react-router-dom"
import AuthLayout from "../components/auth/AuthLayout"
import { useAuth } from "../context/AuthContext"
import { authErrorMessage } from "../lib/authErrors"

export default function ForgotPassword() {
  const { sendPasswordReset } = useAuth()
  const [email, setEmail] = useState("")
  const [error, setError] = useState("")
  const [message, setMessage] = useState("")
  const [busy, setBusy] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError("")
    setMessage("")
    setBusy(true)

    try {
      await sendPasswordReset(email)
      setMessage("Password reset email sent. Use the link in the email to choose a new password.")
    } catch (error) {
      setError(authErrorMessage(error))
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthLayout
      title="Forget Password"
      subtitle="Enter your account email and we'll send a Firebase password-reset link."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block font-jost text-[13px] text-darkgray mb-1.5">
            Email Address
          </label>
          <input
            type="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value)
              setError("")
              setMessage("")
            }}
            placeholder="you@example.com"
            autoComplete="email"
            required
            className="w-full border border-darkgray/25 rounded-md px-4 py-3 font-jost text-[14px] focus:outline-none focus:border-primary transition-colors"
          />
        </div>
        {error && (
          <p className="font-jost text-[13px] text-accent" role="alert">
            {error}
          </p>
        )}
        {message && (
          <p className="font-jost text-[13px] text-green-700 dark:text-green-400" role="status">
            {message}
          </p>
        )}
        <button
          type="submit"
          disabled={busy}
          className="w-full btn-dark py-3.5 rounded-md text-[14px] font-poppins font-medium disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {busy ? "Sending..." : "Send Reset Link"}
        </button>
      </form>

      <p className="text-center font-jost text-[13px] text-darkgray mt-6">
        Already have an account?{" "}
        <Link to="/signin" className="text-primary dark:text-white font-semibold underline underline-offset-2">
          Login
        </Link>
      </p>
    </AuthLayout>
  )
}
