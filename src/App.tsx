import { Component, lazy, Suspense, type ReactNode } from 'react'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { SectionErrorBoundary } from '@/components/ui/section-error-boundary'
import Navbar from '@/components/layout/Navbar'
import Footer from '@/components/layout/Footer'
import Home from '@/pages/Home'
import Components from '@/pages/Components'
import '@/pages/components-library.css'
import Blog from '@/pages/Blog'
import BlogPost from '@/pages/BlogPost'
import RibEye from '@/pages/RibEye'
import RibEyePrivacy from '@/pages/RibEyePrivacy'
import RibEyeTerms from '@/pages/RibEyeTerms'
import Mythika from '@/pages/Mythika'
import MythikaPrivacy from '@/pages/MythikaPrivacy'
import MythikaTerms from '@/pages/MythikaTerms'
import MythikaDeleteAccount from '@/pages/MythikaDeleteAccount'
import RepSet from '@/pages/RepSet'
import RepSetPrivacy from '@/pages/RepSetPrivacy'
import RepSetTerms from '@/pages/RepSetTerms'
import RepSetSupport from '@/pages/RepSetSupport'
import SupaFilm from '@/pages/SupaFilm'
import SupaFilmPrivacy from '@/pages/SupaFilmPrivacy'
import SupaFilmTerms from '@/pages/SupaFilmTerms'
import SupaFilmSupport from '@/pages/SupaFilmSupport'

const MidnightComponent = lazy(() => import('@/pages/MidnightComponent'))
const SlimeComponent = lazy(() => import('@/pages/SlimeComponent'))
const StickerPeelComponent = lazy(() => import('@/pages/StickerPeelComponent'))

class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
    state = { error: null }
    static getDerivedStateFromError(error: Error) { return { error } }
    render() {
        if (this.state.error) {
            return (
                <div className="flex items-center justify-center min-h-[60vh]">
                    <div className="text-center max-w-md px-4">
                        <h1 className="text-5xl font-bold text-main mb-4">Oops.</h1>
                        <p className="text-lg font-bold mb-2">Something went wrong on this page.</p>
                        <p className="text-sm text-foreground/60 mb-6 font-mono">{(this.state.error as Error).message}</p>
                        <a href="/" className="underline font-bold">← Go home</a>
                    </div>
                </div>
            )
        }
        return this.props.children
    }
}

export default function App() {
    return (
        <BrowserRouter>
            <div className="site-shell min-h-screen flex flex-col">
                <Navbar />
                <main id="main-content" className="flex-1">
                    <ErrorBoundary>
                    <Routes>
                        <Route path="/" element={<Home />} />
                        <Route path="/components" element={<Components />} />
                        <Route path="/components/paper-print" element={<Suspense fallback={null}><MidnightComponent key="paper" kind="paper" /></Suspense>} />
                        <Route path="/components/product-box" element={<Suspense fallback={null}><MidnightComponent key="box" kind="box" /></Suspense>} />
                        <Route path="/components/slime" element={<Suspense fallback={null}><SlimeComponent /></Suspense>} />
                        <Route path="/components/sticker-peel" element={<Suspense fallback={null}><StickerPeelComponent /></Suspense>} />
                        <Route path="/blog" element={<SectionErrorBoundary label="Blog"><Blog /></SectionErrorBoundary>} />
                        <Route path="/blog/:slug" element={<SectionErrorBoundary label="Blog post"><BlogPost /></SectionErrorBoundary>} />
                        <Route path="/ribeye" element={<RibEye />} />
                        <Route path="/ribeye/privacy" element={<RibEyePrivacy />} />
                        <Route path="/ribeye/terms" element={<RibEyeTerms />} />
                        <Route path="/mythika" element={<Mythika />} />
                        <Route path="/mythika/privacy" element={<MythikaPrivacy />} />
                        <Route path="/mythika/terms" element={<MythikaTerms />} />
                        <Route path="/mythika/delete-account" element={<MythikaDeleteAccount />} />
                        <Route path="/repset" element={<RepSet />} />
                        <Route path="/repset/privacy" element={<RepSetPrivacy />} />
                        <Route path="/repset/terms" element={<RepSetTerms />} />
                        <Route path="/repset/support" element={<RepSetSupport />} />
                        <Route path="/supafilm" element={<SupaFilm />} />
                        <Route path="/supafilm/privacy" element={<SupaFilmPrivacy />} />
                        <Route path="/supafilm/terms" element={<SupaFilmTerms />} />
                        <Route path="/supafilm/support" element={<SupaFilmSupport />} />
                        <Route
                            path="*"
                            element={
                                <div className="flex items-center justify-center min-h-[60vh]">
                                    <div className="text-center">
                                        <h1 className="text-8xl font-bold text-main">404</h1>
                                        <p className="text-2xl font-bold mt-4">Page not found.</p>
                                        <a href="/" className="mt-6 inline-block underline font-bold">
                                            Go home →
                                        </a>
                                    </div>
                                </div>
                            }
                        />
                    </Routes>
                    </ErrorBoundary>
                </main>
                <Footer />
            </div>
        </BrowserRouter>
    )
}
