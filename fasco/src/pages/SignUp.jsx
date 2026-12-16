import { useRef, useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import { Mail } from "lucide-react"
import AuthLayout from "../components/auth/AuthLayout"
import { ChromeIcon } from "../components/common/BrandIcons"
import { useAuth } from "../context/AuthContext"
import { authErrorMessage } from "../lib/authErrors"

export default function SignUp() {
  const navigate = useNavigate()
  const emailRef = useRef(null)
  const { signUpWithEmail, signInWithGoogle } = useAuth()
  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
  })
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)

  const update = (key) => (e) => {
    setForm((current) => ({ ...current, [key]: e.target.value }))
    setError("")
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError("")

    if (form.password !== form.confirmPassword) {
      setError("Passwords do not match.")
      return
    }

    setBusy(true)

    try {
      await signUpWithEmail(form)
      navigate("/verify-email", { state: { email: form.email } })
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
      navigate(signedInUser.emailVerified ? "/" : "/verify-email")
    } catch (error) {
      setError(authErrorMessage(error))
    } finally {
      setBusy(false)
    }
  }

  const fieldClass =
    "w-full border border-darkgray/25 rounded-md px-4 py-3 font-jost text-[14px] focus:outline-none focus:border-primary transition-colors"

  return (
    <AuthLayout title="Create Account">
      {/* Social buttons */}
      <div className="space-y-3">
        <button
          type="button"
          onClick={handleGoogle}
          disabled={busy}
          className="w-full flex items-center justify-center gap-3 border border-darkgray/25 rounded-md py-3 font-poppins text-[13px] font-medium text-darkgray hover:bg-lightgray transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
        >
          <ChromeIcon size={18} />
          Sign up with Google
        </button>
        <button
          type="button"
          onClick={() => emailRef.current?.focus()}
          disabled={busy}
          className="w-full flex items-center justify-center gap-3 border border-darkgray/25 rounded-md py-3 font-poppins text-[13px] font-medium text-darkgray hover:bg-lightgray transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
        >
          <Mail size={18} />
          Sign up with Email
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
        <div className="grid grid-cols-2 gap-4">
          <input
            type="text"
            value={form.firstName}
            onChange={update("firstName")}
            placeholder="First Name"
            autoComplete="given-name"
            required
            className={fieldClass}
          />
          <input
            type="text"
            value={form.lastName}
            onChange={update("lastName")}
            placeholder="Last Name"
            autoComplete="family-name"
            required
            className={fieldClass}
          />
        </div>
        <input
          ref={emailRef}
          type="email"
          value={form.email}
          onChange={update("email")}
          placeholder="Email Address"
          autoComplete="email"
          required
          className={fieldClass}
        />
        <input
          type="tel"
          value={form.phone}
          onChange={update("phone")}
          placeholder="Phone Number"
          autoComplete="tel"
          required
          className={fieldClass}
        />
        <input
          type="password"
          value={form.password}
          onChange={update("password")}
          placeholder="Password"
          autoComplete="new-password"
          minLength={6}
          required
          className={fieldClass}
        />
        <input
          type="password"
          value={form.confirmPassword}
          onChange={update("confirmPassword")}
          placeholder="Confirm Password"
          autoComplete="new-password"
          minLength={6}
          required
          className={fieldClass}
        />
        <button
          type="submit"
          disabled={busy}
          className="w-full btn-dark py-3.5 rounded-md text-[14px] font-poppins font-medium disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {busy ? "Creating account..." : "Create Account"}
        </button>
      </form>

      {/* Login link */}
      <p className="text-center font-jost text-[13px] text-darkgray mt-6">
        Already have an account?{" "}
        <Link to="/signin" className="text-primary dark:text-white font-semibold underline underline-offset-2">
          Login
        </Link>
      </p>
    </AuthLayout>
  )
}
