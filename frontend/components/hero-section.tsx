"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { ArrowRight } from "lucide-react"
import { motion } from "framer-motion"

export default function HeroSection() {
  const [isHovered, setIsHovered] = useState(false)

  // Simulated content tailored for Rwandan legal literacy
  const languages = ["Kinyarwanda", "English", "Français"]
  const chatScenarios = {
    Kinyarwanda: [
      { sender: "User", text: "Nshaka kumva icyo itegeko ry'ubutaka rya 2021 rivuga ku gukodesha ubutaka bw'umuryango." },
      { sender: "AI", text: "Ukurikije ingingo ya 54 n'iya 55 ya Itegeko N° 27/2021 ryo ku wa 10/06/2021 rigenga ubutaka, dore iby'ingenzi wagakwiye kumenya mu buryo bworoshye:", hasVerified: true },
      { sender: "AI_Bullet", text: "✓ Amasezerano y’ubukode agomba kuba yanditse kugira ngo agire agaciro mu mategeko." },
      { sender: "AI_Bullet", text: "✓ Gukodesha cyangwa kugurisha bisaba uruhushya rwanditse kandi rwemejwe n'abashakanye babana byemewe n'amategeko." },
    ],
    // Simplified English placeholder for logic demonstrating language switching
    English: [
       { sender: "User", text: "Explain the rental process under 2021 Land Law." },
       { sender: "AI", text: "According to Land Law N° 27/2021 (Art. 54-55), lease contracts must be written. Spousal consent is mandatory for lease or sale.", hasVerified: true }
    ],
    // Simplified French placeholder for logic demonstrating language switching
    Français: [
       { sender: "User", text: "Le processus de location sous la loi foncière de 2021." },
       { sender: "AI", text: "Selon la loi foncière N° 27/2021 (Art. 54-55), les contrats de bail doivent être écrits. Le consentement du conjoint est obligatoire.", hasVerified: true }
    ],
  }

  return (
    <section className="bg-white overflow-hidden">
      <div className="container mx-auto px-4 py-20 md:py-32 lg:py-40">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          {/* Left: Content */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="space-y-6"
          >
            <h1 className="text-5xl md:text-6xl lg:text-7xl font-black tracking-tight leading-tight text-gray-950">
              Legal clarity <br className="hidden sm:block" />
              <span className="bg-gradient-to-r from-amber-500 to-red-600 bg-clip-text text-transparent">
                for everyone
              </span>
            </h1>
            
            <p className="text-lg md:text-xl text-gray-600 max-w-lg leading-relaxed">
              Official Gazette-backed legal guidance in Kinyarwanda, English, and French. Resolve land disputes faster with AI-powered insights.
            </p>
            
            <div className="flex flex-col sm:flex-row gap-4 pt-4">
              <Button
                className="bg-gradient-to-r from-amber-600 to-red-700 hover:from-amber-700 hover:to-red-800 text-white px-8 py-6 text-base font-bold rounded-lg shadow-lg hover:shadow-xl transition-all gap-2"
                onMouseEnter={() => setIsHovered(true)}
                onMouseLeave={() => setIsHovered(false)}
              >
                <span>Get Started</span>
                <ArrowRight size={18} className={`transition-transform ${isHovered ? "translate-x-1" : ""}`} />
              </Button>
              <Button variant="outline" className="border-2 border-gray-300 hover:border-gray-400 px-8 py-6 rounded-lg text-base font-bold text-gray-950">
                View Demo
              </Button>
            </div>
          </motion.div>

          {/* Right: Image */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="relative"
          >
            <div className="rounded-2xl overflow-hidden shadow-2xl border border-gray-200">
              <img 
                src="/dashboard-screenshot.png" 
                alt="Amategeko Dashboard"
                className="w-full h-auto"
              />
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  )
}
