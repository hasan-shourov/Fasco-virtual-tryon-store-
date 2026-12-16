import { Outlet } from "react-router-dom"
import Layout from "./components/layout/Layout"
import Home from "./pages/Home"
import Shop from "./pages/Shop"
import ProductDetail from "./pages/ProductDetail"
import Cart from "./pages/Cart"
import Checkout from "./pages/Checkout"
import SignIn from "./pages/SignIn"
import SignUp from "./pages/SignUp"
import ForgotPassword from "./pages/ForgotPassword"
import VerifyEmail from "./pages/VerifyEmail"
import ThankYou from "./pages/ThankYou"
import Wishlist from "./pages/Wishlist"
import AdminProducts from "./pages/AdminProducts"
import AdminOrders from "./pages/AdminOrders"
import StaticPage from "./pages/StaticPage"

function MainLayout() {
  return (
    <Layout>
      <Outlet />
    </Layout>
  )
}

export const routes = [
  {
    element: <MainLayout />,
    children: [
      { path: "/", element: <Home /> },
      { path: "/shop", element: <Shop /> },
      { path: "/product/:id", element: <ProductDetail /> },
      { path: "/cart", element: <Cart /> },
      { path: "/checkout", element: <Checkout /> },
      { path: "/wishlist", element: <Wishlist /> },
      { path: "/admin/products", element: <AdminProducts /> },
      { path: "/admin/orders", element: <AdminOrders /> },
      { path: "/faq", element: <StaticPage pageKey="faq" /> },
      { path: "/contact", element: <StaticPage pageKey="contact" /> },
      { path: "/privacy-policy", element: <StaticPage pageKey="privacy" /> },
      { path: "/terms", element: <StaticPage pageKey="terms" /> },
      { path: "/careers", element: <StaticPage pageKey="careers" /> },
      { path: "/blog", element: <StaticPage pageKey="blog" /> },
      { path: "/invoicing", element: <StaticPage pageKey="invoicing" /> },
      { path: "/contract", element: <StaticPage pageKey="contract" /> },
    ],
  },
  { path: "/signin", element: <SignIn /> },
  { path: "/signup", element: <SignUp /> },
  { path: "/forgot-password", element: <ForgotPassword /> },
  { path: "/verify-email", element: <VerifyEmail /> },
  { path: "/thank-you", element: <ThankYou /> },
]