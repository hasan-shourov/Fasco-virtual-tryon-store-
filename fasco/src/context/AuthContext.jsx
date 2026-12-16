import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useState,
} from "react"
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from "firebase/auth"
import { auth, googleProvider } from "../lib/firebase"

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => auth.currentUser)
  const [loading, setLoading] = useState(() => !auth.currentUser)
  const [revision, bumpRevision] = useReducer((value) => value + 1, 0)

  useEffect(() => {
    return onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser)
      setLoading(false)
      bumpRevision()
    })
  }, [])

  async function signUpWithEmail({ firstName, lastName, email, password }) {
    const credential = await createUserWithEmailAndPassword(auth, email, password)
    const displayName = `${firstName} ${lastName}`.trim()

    if (displayName) {
      await updateProfile(credential.user, { displayName })
    }

    await sendEmailVerification(credential.user)
    await credential.user.reload()
    setUser(credential.user)
    bumpRevision()
    return credential.user
  }

  async function signInWithEmail(email, password) {
    const credential = await signInWithEmailAndPassword(auth, email, password)
    return credential.user
  }

  async function signInWithGoogle() {
    const credential = await signInWithPopup(auth, googleProvider)
    return credential.user
  }

  async function sendVerificationEmail(currentUser = auth.currentUser) {
    if (!currentUser) throw new Error("No signed-in user found.")
    await sendEmailVerification(currentUser)
  }

  async function sendPasswordReset(email) {
    await sendPasswordResetEmail(auth, email)
  }

  async function refreshUser() {
    const currentUser = auth.currentUser
    if (!currentUser) return null

    await currentUser.reload()
    await currentUser.getIdToken(true)
    setUser(currentUser)
    bumpRevision()
    return currentUser
  }

  async function getIdToken(forceRefresh = false) {
    if (!auth.currentUser) return null
    return auth.currentUser.getIdToken(forceRefresh)
  }

  async function signOutUser() {
    await signOut(auth)
    setUser(null)
    bumpRevision()
  }

  const value = useMemo(
    () => ({
      user,
      loading,
      sessionRevision: revision,
      isVerified: Boolean(user?.emailVerified),
      signUpWithEmail,
      signInWithEmail,
      signInWithGoogle,
      sendVerificationEmail,
      sendPasswordReset,
      refreshUser,
      getIdToken,
      signOutUser,
    }),
    [user, loading, revision],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error("useAuth must be used within AuthProvider")
  return context
}
