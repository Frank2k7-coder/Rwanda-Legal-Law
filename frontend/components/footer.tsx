import Link from "next/link"
import { Globe, Mail, ExternalLink } from 'lucide-react';

export default function Footer() {
  const currentYear = new Date().getFullYear()

  return (
    <footer className="bg-gradient-to-b from-gray-900 to-black text-gray-300">
      <div className="container mx-auto px-4 py-16 lg:py-20">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-12 lg:gap-8 mb-16">
          <div className="lg:col-span-2">
            <Link href="/" className="flex items-center gap-2.5 mb-6">
              <div className="w-10 h-10 bg-gradient-to-br from-amber-600 to-red-700 rounded-lg flex items-center justify-center shadow-lg">
                <span className="text-white font-bold text-lg">R</span>
              </div>
              <span className="text-xl font-bold text-white">Rwanda Legal</span>
            </Link>
            <p className="mb-8 max-w-md text-gray-400 leading-relaxed">
              Empowering communities with accessible legal guidance. Official Gazette-backed resources in Kinyarwanda, English, and French.
            </p>
            <div className="flex gap-5">
              <a href="#" className="p-3 bg-gray-800 hover:bg-amber-600 rounded-lg text-gray-400 hover:text-white transition-all" title="Website">
                <Globe size={20} />
                <span className="sr-only">Website</span>
              </a>
              <a href="#" className="p-3 bg-gray-800 hover:bg-amber-600 rounded-lg text-gray-400 hover:text-white transition-all" title="Email">
                <Mail size={20} />
                <span className="sr-only">Email</span>
              </a>
              <a href="#" className="p-3 bg-gray-800 hover:bg-amber-600 rounded-lg text-gray-400 hover:text-white transition-all" title="LinkedIn">
                <ExternalLink size={20} />
                <span className="sr-only">LinkedIn</span>
              </a>
            </div>
          </div>

          <div>
            <h3 className="text-white font-bold mb-6 text-sm uppercase tracking-wider">Product</h3>
            <ul className="space-y-3">
              <li>
                <Link href="#features" className="text-gray-400 hover:text-amber-400 transition-colors font-medium">
                  Features
                </Link>
              </li>
              <li>
                <Link href="#pricing" className="text-gray-400 hover:text-amber-400 transition-colors font-medium">
                  Pricing
                </Link>
              </li>
              <li>
                <Link href="#" className="text-gray-400 hover:text-amber-400 transition-colors font-medium">
                  API Docs
                </Link>
              </li>
              <li>
                <Link href="#" className="text-gray-400 hover:text-amber-400 transition-colors font-medium">
                  Integrations
                </Link>
              </li>
              <li>
                <Link href="#" className="text-gray-400 hover:text-amber-400 transition-colors font-medium">
                  Changelog
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-white font-bold mb-6 text-sm uppercase tracking-wider">Company</h3>
            <ul className="space-y-3">
              <li>
                <Link href="#" className="text-gray-400 hover:text-amber-400 transition-colors font-medium">
                  About Us
                </Link>
              </li>
              <li>
                <Link href="#" className="text-gray-400 hover:text-amber-400 transition-colors font-medium">
                  Blog
                </Link>
              </li>
              <li>
                <Link href="#" className="text-gray-400 hover:text-amber-400 transition-colors font-medium">
                  Careers
                </Link>
              </li>
              <li>
                <Link href="#" className="text-gray-400 hover:text-amber-400 transition-colors font-medium">
                  Press Kit
                </Link>
              </li>
              <li>
                <Link href="#" className="text-gray-400 hover:text-amber-400 transition-colors font-medium">
                  Contact
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-white font-bold mb-6 text-sm uppercase tracking-wider">Resources</h3>
            <ul className="space-y-3">
              <li>
                <Link href="#" className="text-gray-400 hover:text-amber-400 transition-colors font-medium">
                  Community
                </Link>
              </li>
              <li>
                <Link href="#" className="text-gray-400 hover:text-amber-400 transition-colors font-medium">
                  Support Center
                </Link>
              </li>
              <li>
                <Link href="#" className="text-gray-400 hover:text-amber-400 transition-colors font-medium">
                  Partners
                </Link>
              </li>
              <li>
                <Link href="#" className="text-gray-400 hover:text-amber-400 transition-colors font-medium">
                  Status Page
                </Link>
              </li>
              <li>
                <Link href="#" className="text-gray-400 hover:text-amber-400 transition-colors font-medium">
                  Security
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-gray-800 pt-8 flex flex-col md:flex-row justify-between items-center gap-6">
          <p className="text-gray-500 text-sm">&copy; {currentYear} Rwanda Legal AI. All rights reserved.</p>
          <div className="flex gap-8">
            <Link href="#" className="text-gray-500 hover:text-amber-400 transition-colors text-sm font-medium">
              Terms of Service
            </Link>
            <Link href="#" className="text-gray-500 hover:text-amber-400 transition-colors text-sm font-medium">
              Privacy Policy
            </Link>
            <Link href="#" className="text-gray-500 hover:text-amber-400 transition-colors text-sm font-medium">
              Cookie Policy
            </Link>
          </div>
        </div>
      </div>
    </footer>
  )
}
