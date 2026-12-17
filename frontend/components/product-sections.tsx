"use client"

import { motion } from "framer-motion"
import { ArrowRight } from "lucide-react"
import { Button } from "@/components/ui/button"

export default function ProductSections() {
  const sections = [
    {
      id: 1,
      title: "Instant Legal Answers",
      description: "Get Official Gazette-backed responses in seconds, not days. Our AI understands Rwanda's property and family law framework completely.",
      features: [
        "Responses verified against Official Gazette",
        "Multi-language support (Kinyarwanda, English, French)",
        "Real-time legal research",
      ],
      image: "/dashboard-screenshot.png",
      gradient: "from-blue-100 to-blue-50",
      accent: "from-blue-500 to-blue-600",
      reverse: false,
    },
    {
      id: 2,
      title: "Dispute Resolution",
      description: "From initial complaint to final resolution. Track every step of your case with verified legal guidance at each stage.",
      features: [
        "Case management dashboard",
        "Document organization and verification",
        "Progress tracking and timeline",
      ],
      image: "/dashboard-screenshot.png",
      gradient: "from-orange-100 to-orange-50",
      accent: "from-orange-500 to-orange-600",
      reverse: true,
    },
    {
      id: 3,
      title: "Community Integration",
      description: "Built specifically for Rwanda's ecosystem. Whether you're an Abunzi mediator, family, or professional, we have you covered.",
      features: [
        "Customized for different user types",
        "Community-tested guidance",
        "Trusted by mediators and organizations",
      ],
      image: "/dashboard-screenshot.png",
      gradient: "from-purple-100 to-purple-50",
      accent: "from-purple-500 to-purple-600",
      reverse: false,
    },
  ]

  return (
    <section className="bg-white overflow-hidden">
      {sections.map((section) => (
        <motion.div
          key={section.id}
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          viewport={{ once: true }}
          className={`relative py-20 md:py-32 ${section.gradient}`}
        >
          <div className="container mx-auto px-4">
            {/* Clean layout configuration with standard grid setup */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
              
              {/* Content Block - Automatically reorders gracefully on desktop */}
              <div className={`space-y-6 ${section.reverse ? "lg:order-2" : "lg:order-1"}`}>
                <h2 className="text-4xl md:text-5xl font-black tracking-tight text-gray-950">
                  {section.title}
                </h2>
                <p className="text-lg text-gray-600 leading-relaxed max-w-lg">
                  {section.description}
                </p>
                
                <ul className="space-y-4">
                  {section.features.map((feature, i) => (
                    <li key={i} className="flex gap-3 text-gray-700 font-medium">
                      <span className={`h-2 w-2 rounded-full bg-gradient-to-r ${section.accent} flex-shrink-0 mt-2`}></span>
                      {feature}
                    </li>
                  ))}
                </ul>

                <div className="pt-4">
                  <Button className={`bg-gradient-to-r ${section.accent} hover:opacity-90 text-white px-8 py-6 font-bold rounded-lg gap-2`}>
                    Learn More
                    <ArrowRight size={18} />
                  </Button>
                </div>
              </div>

              {/* Image Block - Reorders on desktop based on parameters */}
              <div className={`relative ${section.reverse ? "lg:order-1" : "lg:order-2"}`}>
                <div className="rounded-2xl overflow-hidden shadow-xl border border-gray-200 bg-white">
                  <img 
                    src={section.image}
                    alt={section.title}
                    className="w-full h-auto object-cover"
                  />
                </div>
              </div>

            </div>
          </div>
        </motion.div>
      ))}
    </section>
  )
}