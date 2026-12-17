"use client"

import { useState } from "react"
import { motion } from "framer-motion"
import { Button } from "@/components/ui/button"
import { Users, Scale, Home, GraduationCap, Briefcase, Landmark, Check } from "lucide-react"

export default function UseCasesSection() {
  const [activeTab, setActiveTab] = useState("mediators")

  const useCases = {
    mediators: {
      icon: <Scale className="w-6 h-6" />,
      title: "Abunzi Mediators",
      description: "Empower community mediators with instant access to Official Gazette-backed legal guidance. Resolve land disputes faster with confidence in accurate, verified law references.",
      benefits: [
        "Instant law lookup during mediation sessions",
        "Official Gazette verification for all guidance",
        "Kinyarwanda, English, and French support",
        "Case documentation and evidence compilation",
      ],
      image: "./images/mediators.jpg",
    },
    families: {
      icon: <Home className="w-6 h-6" />,
      title: "Families & Households",
      description: "Help families understand their land and property rights without legal jargon. Get clear answers about inheritance, property disputes, and family law in plain language.",
      benefits: [
        "Simple explanations of complex property law",
        "Inheritance and succession guidance",
        "Dispute resolution strategies",
        "Document templates and checklists",
      ],
      image: "./images/families.jpg",
    },
    professionals: {
      icon: <Briefcase className="w-6 h-6" />,
      title: "Land Professionals",
      description: "Land surveyors, valuers, and professionals gain instant access to current Rwanda property law. Ensure compliance and provide accurate advice backed by verified sources.",
      benefits: [
        "Current Rwanda land law references",
        "Regulatory compliance checks",
        "Property valuation guidance",
        "Client consultation support",
      ],
      image: "./images/professionals.jpg",
    },
    organizations: {
      icon: <Landmark className="w-6 h-6" />,
      title: "NGOs & Organizations",
      description: "Organizations working on land rights and justice issues gain a powerful tool for community education. Scale your impact with AI-assisted legal literacy programs.",
      benefits: [
        "Community legal education resources",
        "Bulk dispute analysis and reporting",
        "Training material generation",
        "Impact measurement and analytics",
      ],
      image: "./images/organizations.jpg",
    },
    students: {
      icon: <GraduationCap className="w-6 h-6" />,
      title: "Law Students & Researchers",
      description: "Access Rwanda's legal framework in structured, searchable format. Study Kinyarwanda law, analyze cases, and build research on solid, verified legal foundations.",
      benefits: [
        "Structured legal framework access",
        "Case law and precedent research",
        "Multi-language legal materials",
        "Study guides and summaries",
      ],
      image: "./images/students.jpg",
    },
    government: {
      icon: <Users className="w-6 h-6" />,
      title: "Government & Policy",
      description: "Support policy makers and government agencies with data-driven insights into land disputes and legal trends. Generate reports and identify areas for policy improvement.",
      benefits: [
        "Dispute trend analysis and reporting",
        "Policy impact assessment",
        "Legal framework documentation",
        "Multi-year analytics dashboards",
      ],
      image: "./images/government.jpg",
    },
  }

  return (
    <section id="use-cases" className="py-24 bg-gradient-to-b from-white to-slate-50">
      <div className="container mx-auto px-4">
        <div className="text-center mb-20">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
          >
            <h2 className="text-4xl md:text-5xl font-bold mb-6 text-gray-900">Built for Rwanda&apos;s Communities</h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto leading-relaxed">
              Whether you&apos;re a mediator, family, organization, or professional, Amategeko provides the legal clarity you need to make confident decisions.
            </p>
          </motion.div>
        </div>

        <div className="flex flex-wrap justify-center gap-3 mb-16">
          {Object.entries(useCases).map(([key, useCase]) => (
            <Button
              key={key}
              variant={activeTab === key ? "default" : "outline"}
              className={`flex items-center gap-2 font-semibold transition-all ${
                activeTab === key
                  ? "bg-gradient-to-r from-amber-600 to-red-700 hover:from-amber-700 hover:to-red-800 text-white shadow-lg"
                  : "border-2 border-gray-300 text-gray-700 hover:border-amber-600 hover:text-amber-700 hover:bg-amber-50"
              }`}
              onClick={() => setActiveTab(key)}
            >
              <span className={activeTab === key ? "text-white" : "text-amber-700"}>{useCase.icon}</span>
              <span>{useCase.title}</span>
            </Button>
          ))}
        </div>

        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="bg-white rounded-2xl overflow-hidden border border-slate-200 shadow-2xl hover:shadow-3xl transition-shadow"
        >
          <div className="flex flex-col lg:flex-row">
            <div className="lg:w-1/2 p-8 lg:p-12">
              <div className="flex items-center gap-4 mb-6">
                <div className="w-14 h-14 bg-gradient-to-br from-amber-100 to-red-100 rounded-xl flex items-center justify-center">
                  <div className="text-amber-700"> {useCases[activeTab].icon}</div>
                </div>
                <h3 className="text-3xl font-bold text-gray-900">{useCases[activeTab].title}</h3>
              </div>
              <p className="text-gray-600 mb-8 text-lg leading-relaxed">{useCases[activeTab].description}</p>

              <h4 className="font-bold text-gray-900 mb-5 text-base uppercase tracking-wide">Key Benefits</h4>
              <ul className="space-y-3 mb-10">
                {useCases[activeTab].benefits.map((benefit, index) => (
                  <li key={index} className="flex items-start gap-3 text-gray-700">
                    <Check size={20} className="text-amber-600 flex-shrink-0 mt-0.5 font-bold" />
                    <span className="font-medium">{benefit}</span>
                  </li>
                ))}
              </ul>

              <Button className="bg-gradient-to-r from-amber-600 to-red-700 hover:from-amber-700 hover:to-red-800 text-white py-6 px-8 font-semibold shadow-lg hover:shadow-xl transition-all">
                Learn More
              </Button>
            </div>
            <div className="lg:w-1/2 bg-gradient-to-br from-slate-100 to-slate-200 flex items-center justify-center p-8">
              <img
                src={useCases[activeTab].image || "/placeholder.svg"}
                alt={`${useCases[activeTab].title} illustration`}
                className="rounded-xl shadow-lg max-w-full h-auto"
              />
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  )
}
