"use client"

import { useState } from "react"
import { motion } from "framer-motion"
import { Button } from "@/components/ui/button"
import { Check } from "lucide-react"

export default function PricingSection() {
  const [isAnnual, setIsAnnual] = useState(true)

  const plans = [
    {
      name: "Starter",
      description: "Perfect for individuals and small projects",
      monthlyPrice: 29,
      annualPrice: 290,
      features: ["2 AI agents", "100 agent runs per month", "Basic integrations", "Email support", "7-day history"],
      cta: "Start Free Trial",
      highlighted: false,
    },
    {
      name: "Professional",
      description: "Ideal for growing teams and businesses",
      monthlyPrice: 99,
      annualPrice: 990,
      features: [
        "10 AI agents",
        "1,000 agent runs per month",
        "Advanced integrations",
        "Priority support",
        "30-day history",
        "Custom agent training",
        "Team collaboration",
      ],
      cta: "Start Free Trial",
      highlighted: true,
    },
    {
      name: "Enterprise",
      description: "For organizations with advanced needs",
      monthlyPrice: null,
      annualPrice: null,
      features: [
        "Unlimited AI agents",
        "Custom agent runs",
        "All integrations",
        "Dedicated support",
        "Unlimited history",
        "Custom agent training",
        "Advanced security",
        "SLA guarantees",
        "On-premise deployment",
      ],
      cta: "Contact Sales",
      highlighted: false,
    },
  ]

  return (
    <section id="pricing" className="py-24 bg-white">
      <div className="container mx-auto px-4">
        <div className="mb-20">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
          >
            <h2 className="text-5xl md:text-6xl font-black mb-6 text-gray-950">Transparent pricing</h2>
            <p className="text-xl text-gray-600 max-w-2xl leading-relaxed">
              Simple, fair pricing that scales with your needs. Start free, upgrade when ready.
            </p>

            <div className="flex items-center justify-center mt-10 mb-16">
              <span className={`mr-3 text-sm font-medium transition-colors ${isAnnual ? "text-gray-500" : "text-gray-900"}`}>Monthly</span>
              <button
                onClick={() => setIsAnnual(!isAnnual)}
                className="relative inline-flex h-8 w-14 items-center rounded-full bg-gray-200 hover:bg-gray-300 transition-colors"
              >
                <span className="sr-only">Toggle pricing period</span>
                <span
                  className={`inline-block h-6 w-6 transform rounded-full bg-white shadow-md transition-transform duration-200 ${
                    isAnnual ? "translate-x-7" : "translate-x-1"
                  }`}
                />
              </button>
              <span className={`ml-3 text-sm font-medium transition-colors ${isAnnual ? "text-gray-900" : "text-gray-500"}`}>
                Annual <span className="ml-1.5 inline-block px-2.5 py-1 bg-green-100 text-green-700 rounded-full text-xs font-bold">Save 20%</span>
              </span>
            </div>
          </motion.div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {plans.map((plan, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
              className={`rounded-2xl overflow-hidden transition-all duration-300 transform hover:-translate-y-2 ${
                plan.highlighted
                  ? "border-2 border-amber-600 shadow-2xl shadow-amber-600/20 ring-1 ring-amber-600/10 scale-105"
                  : "border border-slate-200 shadow-sm hover:shadow-lg hover:border-slate-300"
              }`}
            >
              {plan.highlighted && (
                <div className="bg-gradient-to-r from-amber-600 to-red-700 text-white text-center py-3 text-sm font-bold">★ Most Popular</div>
              )}
              <div className={`p-8 ${plan.highlighted ? "bg-gradient-to-br from-gray-50 to-white" : "bg-white"}`}>
                <h3 className="text-2xl font-bold mb-2 text-gray-900">{plan.name}</h3>
                <p className="text-gray-600 mb-8">{plan.description}</p>
                <div className="mb-8">
                  {plan.monthlyPrice !== null ? (
                    <>
                      <span className="text-5xl font-bold text-gray-900">
                        ${isAnnual ? (plan.annualPrice / 12).toFixed(2) : plan.monthlyPrice}
                      </span>
                      <span className="text-gray-600 font-medium">/month</span>
                      {isAnnual && (
                        <div className="text-sm text-gray-500 mt-2">Billed annually (${plan.annualPrice}/year)</div>
                      )}
                    </>
                  ) : (
                    <span className="text-3xl font-bold text-gray-900">Custom</span>
                  )}
                </div>
                <Button
                  className={`w-full py-6 font-semibold text-base transition-all ${
                    plan.highlighted
                      ? "bg-gradient-to-r from-amber-600 to-red-700 hover:from-amber-700 hover:to-red-800 text-white shadow-lg hover:shadow-xl"
                      : "bg-gray-100 hover:bg-gray-200 text-gray-900 border border-gray-200"
                  }`}
                >
                  {plan.cta}
                </Button>
              </div>
              <div className={`p-8 border-t ${plan.highlighted ? "bg-gradient-to-b from-white to-gray-50 border-amber-200" : "bg-slate-50 border-slate-200"}`}>
                <h4 className="font-bold mb-6 text-gray-900 text-lg">What's included:</h4>
                <ul className="space-y-4">
                  {plan.features.map((feature, i) => (
                    <li key={i} className="flex items-start gap-3">
                      <Check size={20} className={`mt-0.5 flex-shrink-0 font-bold ${plan.highlighted ? "text-amber-600" : "text-green-600"}`} />
                      <span className="text-gray-700 font-medium">{feature}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}
