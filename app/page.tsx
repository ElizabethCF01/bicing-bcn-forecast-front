import { Hero } from "@/components/hero"
import { Features } from "@/components/features"
import { MapSection } from "@/components/map-section"
import { Footer } from "@/components/footer"

export default function Home() {
  return (
    <main className="min-h-screen">
      <Hero />
      <Features />
      <MapSection />
      <Footer />
    </main>
  )
}
