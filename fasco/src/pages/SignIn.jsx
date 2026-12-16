import { useRef, useState } from "react"
import { Link, useLocation, useNavigate } from "react-router-dom"
import { Mail } from "lucide-react"
import AuthLayout from "../components/auth/AuthLayout"
import { ChromeIcon } from "../components/common/BrandIcons"
import { useAuth } from "../context/AuthContext"
import { authErrorMessage } from "../lib/authErrors"

export default function SignIn() {
  const navigate = useNavigate()
  const location = useLocation()
  const returnTo = location.state?.from || "/"
  const emailRef = useRef(null)
  const { signInWithEmail, signInWithGoogle } = useAuth()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError("")
    setBusy(true)

    try {
      const signedInUser = await signInWithEmail(email, password)
      navigate(
        signedInUser.emailVerified ? returnTo : "/verify-email",
        signedInUser.emailVerified ? undefined : { state: { from: returnTo } },
      )
    } catch (error) {
      setError(authErrorMessage(error))
    } finally {
      setBusy(false)
    }
  }

  async function handleGoogle() {
    setError("")
    setBusy(true)

    try {
      const signedInUser = await signInWithGoogle()
      navigate(
        signedInUser.emailVerified ? returnTo : "/verify-email",
        signedInUser.emailVerified ? undefined : { state: { from: returnTo } },
      )
    } catch (error) {
      setError(authErrorMessage(error))
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthLayout title="Sign In To FASCO">
      {/* Social buttons */}
      <div className="space-y-3">
        <button
          type="button"
          onClick={handleGoogle}
          disabled={busy}
          className="w-full flex items-center justify-center gap-3 border border-darkgray/25 rounded-md py-3 font-poppins text-[13px] font-medium text-darkgray hover:bg-lightgray transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
        >
          <ChromeIcon size={18} />
          Sign in with Google
        </button>
        <button
          type="button"
          onClick={() => emailRef.current?.focus()}
          disabled={busy}
          className="w-full flex items-center justify-center gap-3 border border-darkgray/25 rounded-md py-3 font-poppins text-[13px] font-medium text-darkgray hover:bg-lightgray transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
        >
          <Mail size={18} />
          Continue with Email
        </button>
      </div>

      {error && (
        <p className="font-jost text-[13px] text-accent mt-4" role="alert">
          {error}
        </p>
      )}

      {/* OR divider */}
      <div className="flex items-center gap-4 my-6">
        <span className="flex-1 h-px bg-darkgray/20" />
        <span className="font-jost text-[12px] text-mediumgray uppercase tracking-wider">OR</span>
        <span className="flex-1 h-px bg-darkgray/20" />
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block font-jost text-[13px] text-darkgray mb-1.5">
            Email
          </label>
          <input
            ref={emailRef}
            type="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value)
              setError("")
            }}
            placeholder="you@example.com"
            autoComplete="email"
            required
            className="w-full border border-darkgray/25 rounded-md px-4 py-3 font-jost text-[14px] focus:outline-none focus:border-primary transition-colors"
          />
        </div>
        <div>
          <label className="block font-jost text-[13px] text-darkgray mb-1.5">
            Password
          </label>
          <input
            type="password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value)
              setError("")
            }}
            placeholder="••••••••"
            autoComplete="current-password"
            required
            className="w-full border border-darkgray/25 rounded-md px-4 py-3 font-jost text-[14px] focus:outline-none focus:border-primary transition-colors"
          />
        </div>
        <div className="text-right">
          <Link
            to="/forgot-password"
            className="font-jost text-[13px] text-mediumgray hover:text-accent transition-colors"
          >
            Forget Password?
          </Link>
        </div>
        <button
          type="submit"
          disabled={busy}
          className="w-full btn-dark py-3.5 rounded-md text-[14px] font-poppins font-medium disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {busy ? "Signing in..." : "Sign In"}
        </button>
      </form>

      {/* Register */}
      <p className="text-center font-jost text-[13px] text-darkgray mt-6">
        Don't have an account?{" "}
        <Link to="/signup" className="text-primary dark:text-white font-semibold underline underline-offset-2">
          Register Now
        </Link>
      </p>
    </AuthLayout>
  )
}
