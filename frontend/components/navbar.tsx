"use client"

import { useState } from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Menu, X, ArrowRight } from "lucide-react"

export default function Navbar() {
  const [isMenuOpen, setIsMenuOpen] = useState(false)

  return (
    <nav className="sticky top-0 z-50 w-full bg-white border-b border-gray-200">
      <div className="container mx-auto px-4 py-4 flex items-center justify-between">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2 flex-shrink-0">
          <div className="w-9 h-9 bg-gray-950 rounded flex items-center justify-center">
            <span className="text-white font-black text-lg">R</span>
          </div>
          <span className="text-lg font-black text-gray-950 hidden sm:inline">Amategeko</span>
        </Link>

        {/* Desktop Navigation */}
        <div className="hidden lg:flex items-center gap-8">
          <Link href="#features" className="text-sm font-medium text-gray-700 hover:text-gray-950 transition-colors">
            Features
          </Link>
          <Link href="#use-cases" className="text-sm font-medium text-gray-700 hover:text-gray-950 transition-colors">
            Use Cases
          </Link>
          <Link href="#pricing" className="text-sm font-medium text-gray-700 hover:text-gray-950 transition-colors">
            Pricing
          </Link>
          <Link href="#testimonials" className="text-sm font-medium text-gray-700 hover:text-gray-950 transition-colors">
            Testimonials
          </Link>
        </div>

        {/* Desktop Action Buttons */}
        <div className="hidden md:flex items-center gap-4">
          <Button variant="ghost" className="text-gray-700 hover:text-gray-950 font-medium text-sm">
            Sign in
          </Button>
          
          <Button 
            asChild
            className="bg-gradient-to-r from-amber-600 to-red-700 hover:from-amber-700 hover:to-red-800 text-white font-bold text-sm px-6 py-2.5 rounded-lg transition-all gap-2"
          >
            <Link href="/chat">
              Get Started
              <ArrowRight size={14} />
            </Link>
          </Button>
        </div>

        {/* Mobile Menu Button */}
        <button 
          className="md:hidden p-2 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
          onClick={() => setIsMenuOpen(!isMenuOpen)}
          aria-label="Toggle menu"
        >
          {isMenuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {/* Mobile Navigation */}
      {isMenuOpen && (
        <div className="md:hidden border-t border-slate-200/50 bg-white/95 backdrop-blur">
          <div className="container mx-auto px-4 py-4 flex flex-col gap-2">
            <Link
              href="#features"
              className="px-4 py-3 text-gray-700 hover:bg-amber-50 rounded-lg transition-colors font-medium"
              onClick={() => setIsMenuOpen(false)}
            >
              Features
            </Link>
            <Link
              href="#use-cases"
              className="px-4 py-3 text-gray-700 hover:bg-amber-50 rounded-lg transition-colors font-medium"
              onClick={() => setIsMenuOpen(false)}
            >
              Use Cases
            </Link>
            <Link
              href="#pricing"
              className="px-4 py-3 text-gray-700 hover:bg-amber-50 rounded-lg transition-colors font-medium"
              onClick={() => setIsMenuOpen(false)}
            >
              Pricing
            </Link>
            <Link
              href="#testimonials"
              className="px-4 py-3 text-gray-700 hover:bg-amber-50 rounded-lg transition-colors font-medium"
              onClick={() => setIsMenuOpen(false)}
            >
              Testimonials
            </Link>
            <div className="flex flex-col gap-2 pt-4 border-t border-slate-200/50">
              <Button variant="outline" className="w-full border-gray-200 text-gray-700 hover:bg-gray-50 font-medium">
                Sign in
              </Button>
              
              <Button 
                asChild
                className="w-full bg-gradient-to-r from-amber-600 to-red-700 hover:from-amber-700 hover:to-red-800 text-white font-medium"
              >
                <Link href="/chat" onClick={() => setIsMenuOpen(false)}>
                  Get Started
                </Link>
              </Button>
            </div>
          </div>
        </div>
      )}
    </nav>
  )
}
