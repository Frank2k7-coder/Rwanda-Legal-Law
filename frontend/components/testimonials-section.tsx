"use client"

import { motion } from "framer-motion"
import { useState, useEffect } from "react"
import { ChevronLeft, ChevronRight, Quote } from "lucide-react"

export default function TestimonialsSection() {
  const testimonials = [
    {
      quote:
        "Rwanda Legal AI helped our mediation team interpret land statutes clearly and resolve disputes faster than ever.",
      author: "Emmanuel N.",
      title: "Abunzi Mediator",
      company: "Kigali Community Council",
      avatar: "./images/avatar/avatar-1.jpg",
    },
    {
      quote:
        "The multi-lingual summaries make legal frameworks easy for citizens to understand in their own language.",
      author: "Ariane M.",
      title: "Community Liaison",
      company: "Nyamagabe District",
      avatar: "./images/avatar/avatar-2.jpg",
    },
    {
      quote:
        "Official Gazette-backed responses have made our land conflict discussions much more grounded and trusted.",
      author: "Jean Pierre K.",
      title: "Legal Educator",
      company: "Rwanda Legal Literacy Network",
      avatar: "./images/avatar/avatar-3.jpg",
    },
  ]

  const [currentIndex, setCurrentIndex] = useState(0)
  const [autoplay, setAutoplay] = useState(true)

  useEffect(() => {
    if (!autoplay) return
    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % testimonials.length)
    }, 5000)
    return () => clearInterval(interval)
  }, [autoplay, testimonials.length])

  const nextTestimonial = () => {
    setCurrentIndex((prevIndex) => (prevIndex + 1) % testimonials.length)
    setAutoplay(false)
  }

  const prevTestimonial = () => {
    setCurrentIndex((prevIndex) => (prevIndex - 1 + testimonials.length) % testimonials.length)
    setAutoplay(false)
  }

  const getCardPosition = (index: number) => {
    const position = (index - currentIndex + testimonials.length) % testimonials.length
    return position <= testimonials.length / 2 ? position : position - testimonials.length
  }

  const getRotationY = (index: number) => {
    const cardPosition = getCardPosition(index)
    return (cardPosition / testimonials.length) * 360
  }

  const getScale = (index: number) => {
    const cardPosition = Math.abs(getCardPosition(index))
    return 1 - cardPosition * 0.15
  }

  const getZIndex = (index: number  ) => {
    const cardPosition = Math.abs(getCardPosition(index))
    return testimonials.length - cardPosition
  }

  return (
    <section id="testimonials" className="py-24 bg-gradient-to-b from-white via-slate-50 to-white">
      <div className="container mx-auto px-4">
        <div className="text-center mb-20">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
          >
            <h2 className="text-4xl md:text-5xl font-bold mb-6 text-gray-900">Trusted by Communities</h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto leading-relaxed">
              See how mediators, organizations, and communities are transforming legal access with Amategeko.
            </p>
          </motion.div>
        </div>

        {/* 3D Carousel Container */}
        <div className="relative h-96 md:h-80 flex items-center justify-center">
          {/* Perspective wrapper for 3D effect */}
          <div 
            style={{ perspective: "1200px" }}
            className="w-full h-full flex items-center justify-center"
          >
            {/* Card cylinder */}
            <div className="relative w-full max-w-2xl h-full">
              {testimonials.map((testimonial, index) => (
                <motion.div
                  key={index}
                  initial={false}
                  animate={{
                    rotateY: getRotationY(index),
                    scale: getScale(index),
                    opacity: getScale(index) > 0.4 ? 1 : 0.3,
                    zIndex: getZIndex(index),
                    x: getCardPosition(index) * 40,
                  }}
                  transition={{
                    type: "spring",
                    stiffness: 300,
                    damping: 30,
                  }}
                  className="absolute inset-0 w-full h-full"
                  style={{ transformStyle: "preserve-3d" }}
                  onMouseEnter={() => setAutoplay(false)}
                  onMouseLeave={() => setAutoplay(true)}
                >
                  <div className="w-full h-full bg-white rounded-2xl p-8 md:p-12 shadow-2xl border border-slate-200 flex flex-col justify-between"
                    style={{ backfaceVisibility: "hidden" }}
                  >
                    <div>
                      <div className="text-amber-600/30 mb-6">
                        <Quote size={48} fill="currentColor" />
                      </div>
                      <p className="text-lg md:text-xl text-gray-900 italic font-medium leading-relaxed mb-8">
                        &quot;{testimonial.quote}&quot;
                      </p>
                    </div>

                    {/* Author Info */}
                    <div className="flex items-center gap-4 pt-8 border-t border-slate-200">
                      <img
                        src={testimonial.avatar || "/placeholder.svg"}
                        alt={testimonial.author}
                        className="w-14 h-14 rounded-full object-cover border-2 border-amber-200 shadow-md flex-shrink-0"
                      />
                      <div>
                        <h4 className="font-bold text-gray-900">{testimonial.author}</h4>
                        <p className="text-sm text-gray-600 font-medium">{testimonial.title}</p>
                        <p className="text-sm text-amber-700 font-semibold">{testimonial.company}</p>
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </div>

        {/* Controls */}
        <div className="flex justify-center items-center mt-16 gap-6">
          <motion.button
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.95 }}
            onClick={prevTestimonial}
            className="p-3 rounded-full bg-white border-2 border-slate-200 text-gray-700 hover:border-amber-600 hover:text-amber-600 hover:bg-amber-50 shadow-lg transition-all"
            aria-label="Previous testimonial"
          >
            <ChevronLeft size={24} />
          </motion.button>

          <div className="flex items-center gap-3">
            {testimonials.map((_, index) => (
              <motion.button
                key={index}
                onClick={() => {
                  setCurrentIndex(index)
                  setAutoplay(false)
                }}
                whileHover={{ scale: 1.2 }}
                className={`rounded-full transition-all ${
                  index === currentIndex
                    ? "w-8 h-3 bg-gradient-to-r from-amber-600 to-red-700 shadow-lg"
                    : "w-3 h-3 bg-slate-300 hover:bg-amber-400"
                }`}
                aria-label={`Go to testimonial ${index + 1}`}
              />
            ))}
          </div>

          <motion.button
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.95 }}
            onClick={nextTestimonial}
            className="p-3 rounded-full bg-white border-2 border-slate-200 text-gray-700 hover:border-amber-600 hover:text-amber-600 hover:bg-amber-50 shadow-lg transition-all"
            aria-label="Next testimonial"
          >
            <ChevronRight size={24} />
          </motion.button>
        </div>
      </div>
    </section>
  )
}
