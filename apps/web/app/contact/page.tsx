import React from 'react';
import Image from 'next/image';
import type { Metadata } from 'next';
import { MapPin, Mail, Phone, MessageCircle } from 'lucide-react';
import { Navbar } from '../../components/layout/Navbar';
import { Footer } from '../../components/layout/Footer';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';

export const metadata: Metadata = {
  title: 'Contact Us | KejaLens',
  description: 'Get in touch with the KejaLens team. We\'re here to help.',
};

export default function ContactPage() {
  return (
    <>
      <Navbar />
      <main>
        {/* Hero */}
        <section className="relative py-24 overflow-hidden">
          <Image
            src="/images/contact/nairobi.jpg"
            alt="Aerial view of the Nairobi skyline, the home city of the KejaLens team"
            fill
            priority
            className="object-cover"
            sizes="100vw"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-night/90 via-black/50 to-night-deep" />
          <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center">
            <span className="section-kicker block mb-2">We&apos;re here to help</span>
            <h1 className="font-serif text-4xl text-white mb-3">Get in Touch</h1>
            <p className="text-white/80 text-base max-w-xl mx-auto">
              Have a question about a listing, need help with your account or want to partner with us? We&apos;re here.
            </p>
          </div>
        </section>

        <section className="bg-background py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
              {/* Contact form */}
              <div className="bg-white rounded-2xl border border-surface p-8 shadow-sm">
                <h2 className="font-serif text-2xl text-ink mb-6">Send a Message</h2>
                <form className="flex flex-col gap-5">
                  <Input id="contact-name" label="Your Name" placeholder="Jane Mwangi" required />
                  <Input
                    id="contact-email"
                    label="Email address"
                    type="email"
                    placeholder="jane@example.com"
                    required
                  />
                  <div className="flex flex-col gap-1">
                    <label htmlFor="contact-message" className="text-sm font-medium text-ink">
                      Message <span className="text-error ml-0.5">*</span>
                    </label>
                    <textarea
                      id="contact-message"
                      rows={5}
                      placeholder="How can we help you?"
                      className="block w-full rounded-lg border border-surface px-3 py-2.5 text-sm text-ink placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent resize-none"
                    />
                  </div>
                  <Button variant="primary" size="md" type="submit">
                    Send Message
                  </Button>
                </form>
              </div>

              {/* Contact details */}
              <div className="flex flex-col gap-8">
                <div>
                  <h2 className="font-serif text-2xl text-ink mb-6">Contact Details</h2>
                  <div className="flex flex-col gap-5">
                    <div className="flex items-start gap-3">
                      <MapPin size={18} className="text-primary mt-0.5 shrink-0" />
                      <div>
                        <p className="text-sm font-medium text-ink">Address</p>
                        <p className="text-sm text-ink-secondary">Nairobi, Kenya</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <Mail size={18} className="text-primary mt-0.5 shrink-0" />
                      <div>
                        <p className="text-sm font-medium text-ink">Email</p>
                        <a
                          href="mailto:kejalens@ellines.co.ke"
                          className="text-sm text-ink-secondary hover:text-primary transition-colors"
                        >
                          kejalens@ellines.co.ke
                        </a>
                        <a
                          href="mailto:info@ellines.co.ke"
                          className="text-sm text-ink-secondary hover:text-primary transition-colors block mt-1"
                        >
                          info@ellines.co.ke
                        </a>
                        <a
                          href="mailto:kejalens@gmail.com"
                          className="text-sm text-ink-secondary hover:text-primary transition-colors block mt-1"
                        >
                          kejalens@gmail.com
                        </a>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <Phone size={18} className="text-primary mt-0.5 shrink-0" />
                      <div>
                        <p className="text-sm font-medium text-ink">Phone</p>
                        <a
                          href="tel:+254728807213"
                          className="text-sm text-ink-secondary hover:text-primary transition-colors block"
                        >
                          +254 728 807 213
                        </a>
                        <a
                          href="tel:+254748255466"
                          className="text-sm text-ink-secondary hover:text-primary transition-colors block mt-1"
                        >
                          +254 748 255 466 <span className="text-xs">(Business WhatsApp / Call)</span>
                        </a>
                        <a
                          href="tel:+254715660702"
                          className="text-sm text-ink-secondary hover:text-primary transition-colors block mt-1"
                        >
                          +254 715 660 702 <span className="text-xs">(Marketing — WhatsApp / Call)</span>
                        </a>
                      </div>
                    </div>
                  </div>
                </div>

                {/* WhatsApp CTA */}
                <div className="bg-[#25D366]/10 rounded-xl p-5 flex flex-col gap-3">
                  <div className="flex items-center gap-2">
                    <MessageCircle size={20} className="text-[#25D366]" />
                    <h3 className="font-semibold text-ink text-sm">Chat on WhatsApp</h3>
                  </div>
                  <p className="text-sm text-ink-secondary">
                    For faster responses, message us on WhatsApp. Available Monday to Friday, 8am–6pm.
                  </p>
                  <div className="flex flex-col sm:flex-row gap-3">
                    <a
                      href="https://wa.me/254748255466?text=Hello%20KejaLens%2C%20I%20need%20help%20with..."
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-2 rounded-lg font-medium px-5 py-2.5 text-sm bg-[#25D366] text-white hover:bg-[#1ebe59] transition-colors"
                    >
                      <MessageCircle size={16} />
                      Business WhatsApp
                    </a>
                    <a
                      href="https://wa.me/254715660702?text=Hello%2C%20I%20would%20like%20to%20enquire%20about%20KejaLens..."
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-2 rounded-lg font-medium px-5 py-2.5 text-sm border border-[#25D366] text-[#25D366] hover:bg-[#25D366]/10 transition-colors"
                    >
                      <MessageCircle size={16} />
                      Marketing Team
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
