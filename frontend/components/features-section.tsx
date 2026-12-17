"use client"

import { motion } from "framer-motion"
import { Brain, Workflow, Layers, Shield, Zap, Code } from "lucide-react"

export default function FeaturesSection() {
  const features = [
    {
      icon: <Brain className="h-6 w-6" />,
      title: "Instant Legal Answers",
      description: "Get Official Gazette-backed responses in seconds, not days. Verified against Rwanda's property and family law.",
    },
    {
      icon: <Workflow className="h-6 w-6" />,
      title: "Multi-Language Support",
      description: "Access guidance in Kinyarwanda, English, and French. No language barriers to legal clarity.",
    },
    {
      icon: <Layers className="h-6 w-6" />,
      title: "Case Management",
      description: "Organize disputes, track mediation progress, and document evidence all in one place.",
    },
    {
      icon: <Shield className="h-6 w-6" />,
      title: "Verified Sources",
      description: "Every answer linked to Rwanda's Official Gazette and verified legal sources you can trust.",
    },
    {
      icon: <Zap className="h-6 w-6" />,
      title: "Dispute Resolution",
      description: "From initial complaint to resolution, guided every step by verified legal frameworks.",
    },
    {
      icon: <Code className="h-6 w-6" />,
      title: "Community Integration",
      description: "Built for Abunzi mediators, families, professionals, and organizations in Rwanda.",
    },
  ]

  return (
    <section id="features" className="py-24 bg-white">
      <div className="container mx-auto px-4">
        <div className="mb-20">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
          >
            <h2 className="text-5xl md:text-6xl font-black mb-6 text-gray-950">Everything you need</h2>
            <p className="text-xl text-gray-600 max-w-2xl leading-relaxed">
              Purpose-built for Rwanda's legal ecosystem. Transform complex law into clear guidance.
            </p>
          </motion.div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((feature, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
              className="group relative bg-white p-8 rounded-2xl border border-gray-200 shadow-sm hover:shadow-xl transition-all duration-300 hover:-translate-y-2 overflow-hidden"
            >
              {/* Gradient background accent */}
              <div className="absolute -top-40 -right-40 w-80 h-80 bg-gradient-to-br from-amber-100/50 to-red-100/50 rounded-full blur-3xl opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
              
              <div className="relative z-10">
                <div className="w-12 h-12 bg-gradient-to-br from-amber-400 to-red-500 rounded-lg flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                  <div className="text-white">{feature.icon}</div>
                </div>
                <h3 className="text-lg font-bold mb-3 text-gray-950">{feature.title}</h3>
                <p className="text-gray-600 text-sm leading-relaxed">{feature.description}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}
