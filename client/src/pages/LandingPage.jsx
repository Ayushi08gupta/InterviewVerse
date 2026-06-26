import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import Toast from '../components/ui/Toast';

const features = [
  { icon: '🤖', title: 'AI-Powered Questions', desc: 'Adaptive questions generated based on your resume, skills, and performance in real-time.' },
  { icon: '📊', title: 'Instant Evaluation', desc: 'Get scored on technical knowledge, communication, clarity, and leadership immediately.' },
  { icon: '📄', title: 'Resume Parsing', desc: 'Upload your PDF resume. AI extracts skills, projects, and experience automatically.' },
  { icon: '🎯', title: 'Three Interview Types', desc: 'HR, Technical, and Managerial interviews tailored to your target role.' },
  { icon: '📋', title: 'Detailed PDF Reports', desc: 'Download professional interview performance reports with actionable insights.' },
  { icon: '📈', title: 'Progress Tracking', desc: 'Track your improvement over time with visual performance dashboards and charts.' }
];

const steps = [
  { step: '01', title: 'Upload Resume', desc: 'Upload your PDF resume. AI parses your skills, experience, and projects.' },
  { step: '02', title: 'Choose Interview Type', desc: 'Select HR, Technical, or Managerial interview with your preferred difficulty.' },
  { step: '03', title: 'Interview with AI', desc: 'Answer AI-generated adaptive questions in a realistic interview environment.' },
  { step: '04', title: 'Get Report', desc: 'Receive detailed scores, strengths, weaknesses, and PDF report instantly.' }
];

const stats = [
  { value: '50K+', label: 'Mock Interviews' },
  { value: '95%', label: 'User Satisfaction' },
  { value: '3', label: 'Interview Types' },
  { value: '10K+', label: 'Students Placed' }
];

const testimonials = [
  { name: 'Arjun Sharma', role: 'Software Engineer @ Google', text: 'InterviewVerse AI helped me crack my Google interview. The technical questions were spot-on and the feedback was incredibly detailed.', avatar: 'A' },
  { name: 'Priya Patel', role: 'Product Manager @ Microsoft', text: 'The managerial interview prep was exceptional. I felt so confident walking into my actual interview after practicing here.', avatar: 'P' },
  { name: 'Ravi Kumar', role: 'Full Stack Developer @ Razorpay', text: 'The adaptive AI questions pushed me harder when I answered well. Best interview prep tool I have used.', avatar: 'R' }
];

const faqs = [
  { q: 'Is InterviewVerse AI free?', a: 'Yes, the platform is free to use during our beta phase with full access to all features.' },
  { q: 'What types of interviews are available?', a: 'We offer HR (behavioral), Technical (coding/system design), and Managerial (leadership/ownership) interview types.' },
  { q: 'How does the AI evaluate my answers?', a: 'Our AI analyzes word count, structure, use of examples, technical keywords, and overall coherence to generate scores.' },
  { q: 'Can I download my interview report?', a: 'Yes, after completing an interview you can download a professional PDF report with your full performance analysis.' },
  { q: 'Do I need to enable microphone or camera?', a: 'No. InterviewVerse AI works entirely through text input - no voice or video processing required.' }
];

const FadeIn = ({ children, delay = 0, className = '' }) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true }}
    transition={{ duration: 0.5, delay }}
    className={className}
  >
    {children}
  </motion.div>
);

export default function LandingPage() {
  const [faqOpen, setFaqOpen] = useState(null);
  const [contactForm, setContactForm] = useState({ name: '', email: '', message: '' });

  return (
    <div className="min-h-screen bg-dark-400 text-white overflow-x-hidden">
      {/* Navbar */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-dark-400/80 backdrop-blur-xl border-b border-white/5">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-primary-500 flex items-center justify-center text-lg">⚡</div>
            <span className="font-bold text-white text-lg">InterviewVerse AI</span>
          </Link>
          <div className="hidden md:flex items-center gap-8 text-sm font-medium text-gray-400">
            <a href="#features" className="hover:text-white transition-colors">Features</a>
            <a href="#how-it-works" className="hover:text-white transition-colors">How It Works</a>
            <a href="#testimonials" className="hover:text-white transition-colors">Testimonials</a>
            <a href="#faq" className="hover:text-white transition-colors">FAQ</a>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/login" className="text-sm font-semibold text-gray-300 hover:text-white transition-colors px-4 py-2">Login</Link>
            <Link to="/register">
              <motion.button whileTap={{ scale: 0.95 }} className="btn-primary text-sm py-2 px-5">
                Get Started Free
              </motion.button>
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative min-h-screen flex items-center justify-center pt-20 pb-20 overflow-hidden">
        <div className="absolute inset-0 hero-pattern opacity-30" />
        <div className="absolute top-1/3 left-1/4 w-96 h-96 bg-primary-500/10 rounded-full blur-3xl" />
        <div className="absolute bottom-1/3 right-1/4 w-64 h-64 bg-purple-500/10 rounded-full blur-3xl" />

        <div className="relative max-w-5xl mx-auto px-6 text-center">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5 }}
          >
            <div className="inline-flex items-center gap-2 bg-primary-500/15 border border-primary-500/30 rounded-full px-4 py-1.5 text-sm text-primary-400 font-medium mb-6">
              <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
              AI-Powered Interview Platform
            </div>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="text-5xl md:text-7xl font-black text-white mb-6 leading-tight"
          >
            Ace Every
            <span className="gradient-text"> Interview</span>
            <br />with AI
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="text-xl text-gray-400 mb-10 max-w-2xl mx-auto"
          >
            Practice realistic HR, Technical & Managerial interviews powered by AI. 
            Get instant feedback, detailed reports, and land your dream job.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="flex flex-col sm:flex-row items-center justify-center gap-4"
          >
            <Link to="/register">
              <motion.button whileTap={{ scale: 0.95 }} className="btn-primary text-base px-8 py-4 animate-pulse-glow">
                Start Free Interview →
              </motion.button>
            </Link>
            <a href="#how-it-works" className="btn-secondary text-base px-8 py-4">
              See How It Works
            </a>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.5 }}
            className="mt-16 glass rounded-2xl overflow-hidden border border-white/10 shadow-2xl shadow-primary-500/10 mx-auto max-w-3xl"
          >
            <div className="bg-dark-200/80 px-4 py-3 flex items-center gap-2 border-b border-white/5">
              <div className="w-3 h-3 rounded-full bg-red-500" />
              <div className="w-3 h-3 rounded-full bg-yellow-500" />
              <div className="w-3 h-3 rounded-full bg-green-500" />
              <span className="ml-4 text-xs text-gray-500 font-medium">AI Interview Room — Technical Interview</span>
            </div>
            <div className="p-6 text-left space-y-4">
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-full bg-primary-500/30 flex items-center justify-center text-sm shrink-0">🤖</div>
                <div className="glass rounded-xl rounded-tl-none p-4 text-sm text-gray-300">
                  <span className="text-primary-400 font-semibold">AI Interviewer:</span> Explain the concept of JWT authentication and how you would implement refresh token rotation in a production app.
                </div>
              </div>
              <div className="flex items-start gap-3 justify-end">
                <div className="glass rounded-xl rounded-tr-none p-4 text-sm text-gray-300 max-w-md">
                  <span className="text-green-400 font-semibold">You:</span> JWT (JSON Web Token) is a stateless authentication mechanism... refresh tokens allow long-lived sessions while keeping access tokens short-lived...
                  <span className="animate-pulse">|</span>
                </div>
                <div className="w-8 h-8 rounded-full bg-green-500/30 flex items-center justify-center text-sm shrink-0">👤</div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Stats */}
      <section className="py-16 bg-dark-300/50">
        <div className="max-w-5xl mx-auto px-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {stats.map((stat, i) => (
              <FadeIn key={i} delay={i * 0.1} className="text-center">
                <div className="text-4xl font-black gradient-text">{stat.value}</div>
                <div className="text-gray-400 mt-1">{stat.label}</div>
              </FadeIn>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-24 max-w-7xl mx-auto px-6">
        <FadeIn className="text-center mb-16">
          <div className="text-primary-400 text-sm font-semibold uppercase tracking-wider mb-3">Features</div>
          <h2 className="section-title">Everything You Need to Ace Interviews</h2>
          <p className="text-gray-400 max-w-2xl mx-auto">A complete AI-powered platform built specifically for students and professionals preparing for placements.</p>
        </FadeIn>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((f, i) => (
            <FadeIn key={i} delay={i * 0.08}>
              <motion.div whileHover={{ y: -4 }} className="glass-card h-full">
                <div className="text-4xl mb-4">{f.icon}</div>
                <h3 className="text-lg font-bold text-white mb-2">{f.title}</h3>
                <p className="text-gray-400 text-sm leading-relaxed">{f.desc}</p>
              </motion.div>
            </FadeIn>
          ))}
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="py-24 bg-dark-300/30">
        <div className="max-w-5xl mx-auto px-6">
          <FadeIn className="text-center mb-16">
            <div className="text-primary-400 text-sm font-semibold uppercase tracking-wider mb-3">Process</div>
            <h2 className="section-title">How InterviewVerse Works</h2>
          </FadeIn>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            {steps.map((s, i) => (
              <FadeIn key={i} delay={i * 0.1} className="relative">
                <div className="text-center">
                  <div className="w-16 h-16 rounded-2xl bg-primary-500/20 border border-primary-500/30 flex items-center justify-center text-primary-400 font-black text-xl mx-auto mb-4">
                    {s.step}
                  </div>
                  <h3 className="font-bold text-white mb-2">{s.title}</h3>
                  <p className="text-gray-400 text-sm">{s.desc}</p>
                </div>
                {i < steps.length - 1 && (
                  <div className="hidden lg:block absolute top-8 left-full w-full h-px bg-gradient-to-r from-primary-500/30 to-transparent" />
                )}
              </FadeIn>
            ))}
          </div>
        </div>
      </section>

      {/* Interview Types */}
      <section className="py-24 max-w-7xl mx-auto px-6">
        <FadeIn className="text-center mb-16">
          <h2 className="section-title">Three Interview Types</h2>
          <p className="text-gray-400">Choose the interview type that matches your target role and career stage.</p>
        </FadeIn>
        <div className="grid md:grid-cols-3 gap-6">
          {[
            { type: 'HR Interview', icon: '🤝', color: 'blue', desc: 'Behavioral questions on strengths, weaknesses, teamwork, goals, and leadership using STAR methodology.', tags: ['Strengths & Weaknesses', 'Teamwork', 'Career Goals', 'Leadership'] },
            { type: 'Technical Interview', icon: '💻', color: 'purple', desc: 'Adaptive technical questions generated from your resume skills, projects, and selected technologies.', tags: ['Data Structures', 'System Design', 'Code Architecture', 'Best Practices'] },
            { type: 'Managerial Interview', icon: '📊', color: 'amber', desc: 'Leadership and ownership questions about communication, decision-making, and team management.', tags: ['Ownership', 'Communication', 'Decision Making', 'Team Management'] }
          ].map((item, i) => (
            <FadeIn key={i} delay={i * 0.1}>
              <motion.div whileHover={{ y: -5 }} className="glass-card h-full">
                <div className="text-5xl mb-4">{item.icon}</div>
                <h3 className="text-xl font-bold text-white mb-3">{item.type}</h3>
                <p className="text-gray-400 text-sm mb-4">{item.desc}</p>
                <div className="flex flex-wrap gap-2">
                  {item.tags.map(tag => (
                    <span key={tag} className="text-xs bg-white/5 border border-white/10 px-2.5 py-1 rounded-full text-gray-300">{tag}</span>
                  ))}
                </div>
              </motion.div>
            </FadeIn>
          ))}
        </div>
      </section>

      {/* Testimonials */}
      <section id="testimonials" className="py-24 bg-dark-300/30">
        <div className="max-w-7xl mx-auto px-6">
          <FadeIn className="text-center mb-16">
            <div className="text-primary-400 text-sm font-semibold uppercase tracking-wider mb-3">Testimonials</div>
            <h2 className="section-title">Students Love InterviewVerse</h2>
          </FadeIn>
          <div className="grid md:grid-cols-3 gap-6">
            {testimonials.map((t, i) => (
              <FadeIn key={i} delay={i * 0.1}>
                <div className="glass-card h-full">
                  <div className="flex items-center gap-1 mb-4">
                    {[...Array(5)].map((_, j) => <span key={j} className="text-yellow-400">★</span>)}
                  </div>
                  <p className="text-gray-300 text-sm leading-relaxed mb-6">"{t.text}"</p>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-primary-500/30 flex items-center justify-center font-bold text-primary-400">
                      {t.avatar}
                    </div>
                    <div>
                      <p className="font-semibold text-white text-sm">{t.name}</p>
                      <p className="text-xs text-gray-400">{t.role}</p>
                    </div>
                  </div>
                </div>
              </FadeIn>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="py-24 max-w-3xl mx-auto px-6">
        <FadeIn className="text-center mb-16">
          <h2 className="section-title">Frequently Asked Questions</h2>
        </FadeIn>
        <div className="space-y-4">
          {faqs.map((faq, i) => (
            <FadeIn key={i} delay={i * 0.05}>
              <div className="glass rounded-xl overflow-hidden">
                <button
                  className="w-full flex items-center justify-between px-6 py-4 text-left"
                  onClick={() => setFaqOpen(faqOpen === i ? null : i)}
                >
                  <span className="font-semibold text-white">{faq.q}</span>
                  <span className={`text-primary-400 transition-transform duration-200 ${faqOpen === i ? 'rotate-45' : ''}`}>+</span>
                </button>
                <motion.div
                  initial={false}
                  animate={{ height: faqOpen === i ? 'auto' : 0, opacity: faqOpen === i ? 1 : 0 }}
                  className="overflow-hidden"
                >
                  <p className="px-6 pb-4 text-gray-400 text-sm">{faq.a}</p>
                </motion.div>
              </div>
            </FadeIn>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="py-24 bg-gradient-to-b from-dark-400 to-dark-300">
        <div className="max-w-3xl mx-auto px-6 text-center">
          <FadeIn>
            <h2 className="text-4xl md:text-5xl font-black text-white mb-6">
              Ready to Land Your <span className="gradient-text">Dream Job?</span>
            </h2>
            <p className="text-gray-400 mb-8 text-lg">Join thousands of students who've improved their interview performance with InterviewVerse AI.</p>
            <Link to="/register">
              <motion.button whileTap={{ scale: 0.95 }} className="btn-primary text-lg px-10 py-4">
                Start Free Today →
              </motion.button>
            </Link>
          </FadeIn>
        </div>
      </section>

      {/* Contact */}
      <section id="contact" className="py-24 max-w-2xl mx-auto px-6">
        <FadeIn className="text-center mb-12">
          <h2 className="section-title">Contact Us</h2>
          <p className="text-gray-400">Have questions? We'd love to hear from you.</p>
        </FadeIn>
        <FadeIn>
          <div className="glass-card">
            <div className="space-y-4">
              <input
                placeholder="Your Name"
                value={contactForm.name}
                onChange={e => setContactForm(p => ({ ...p, name: e.target.value }))}
                className="input-field"
              />
              <input
                placeholder="Your Email"
                value={contactForm.email}
                onChange={e => setContactForm(p => ({ ...p, email: e.target.value }))}
                className="input-field"
              />
              <textarea
                placeholder="Your Message"
                rows={4}
                value={contactForm.message}
                onChange={e => setContactForm(p => ({ ...p, message: e.target.value }))}
                className="input-field resize-none"
              />
              <button className="btn-primary w-full" onClick={() => alert('Message sent! (Configure email in production)')}>
                Send Message
              </button>
            </div>
          </div>
        </FadeIn>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/5 py-12 px-6">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-primary-500 flex items-center justify-center text-sm">⚡</div>
            <span className="font-bold text-white">InterviewVerse AI</span>
          </div>
          <p className="text-gray-500 text-sm">© 2024 InterviewVerse AI. Built for students, by developers. All rights reserved.</p>
          <div className="flex gap-6 text-sm text-gray-500">
            <Link to="/login" className="hover:text-white transition-colors">Login</Link>
            <Link to="/register" className="hover:text-white transition-colors">Register</Link>
          </div>
        </div>
      </footer>

      <Toast />
    </div>
  );
}
