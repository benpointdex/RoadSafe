import type React from "react"
import { Link } from "react-router-dom"
import {
  AlertTriangle,
  MapPin,
  Brain,
  Wrench,
  ShieldCheck,
  Clock,
  Car,
  Navigation,
  Zap,
  Star,
  Users,
  CheckCircle2,
  TrendingUp,
  Award,
  Phone,
  Sparkles,
  ArrowRight,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import Icon from "./hero.png"

// ===== Metric Component =====
function Metric({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ElementType
  label: string
  value: string
}) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-border/50 bg-gradient-to-br from-card to-card/50 px-4 py-3 shadow-lg hover:shadow-xl hover:scale-105 transition-all duration-300 backdrop-blur-sm">
      <div className="rounded-lg bg-gradient-to-br from-blue-600 to-blue-800 p-2.5 shadow-md">
        <Icon className="h-5 w-5 text-white" aria-hidden="true" />
      </div>
      <div className="leading-tight">
        <div className="text-xs font-medium text-muted-foreground uppercase tracking-wide">{label}</div>
        <div className="text-base font-bold text-foreground">{value}</div>
      </div>
    </div>
  )
}

// ===== Feature Component =====
function Feature({
  icon: Icon,
  title,
  desc,
}: {
  icon: React.ElementType
  title: string
  desc: string
}) {
  return (
    <Card className="group border-border/50 bg-gradient-to-br from-card to-card/80 hover:shadow-2xl hover:scale-105 transition-all duration-500 backdrop-blur-sm overflow-hidden relative">
      <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 to-yellow-500/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
      <CardHeader className="relative">
        <div className="flex items-center gap-4">
          <div className="rounded-xl bg-gradient-to-br from-blue-600 to-blue-800 p-3 shadow-lg group-hover:shadow-xl group-hover:scale-110 transition-all duration-300">
            <Icon className="h-6 w-6 text-white" aria-hidden="true" />
          </div>
          <CardTitle className="text-foreground text-lg font-bold">{title}</CardTitle>
        </div>
      </CardHeader>
      <CardContent className="relative">
        <p className="text-sm text-muted-foreground leading-relaxed">{desc}</p>
      </CardContent>
    </Card>
  )
}

// ===== Testimonial Component =====
function Testimonial({
  name,
  role,
  content,
  rating,
}: {
  name: string
  role: string
  content: string
  rating: number
}) {
  return (
    <Card className="border-border/50 bg-gradient-to-br from-card to-card/80 shadow-lg hover:shadow-xl transition-all duration-300">
      <CardContent className="pt-6">
        <div className="flex gap-1 mb-3">
          {[...Array(rating)].map((_, i) => (
            <Star key={i} className="h-4 w-4 fill-yellow-500 text-yellow-500" />
          ))}
        </div>
        <p className="text-sm text-muted-foreground italic mb-4 leading-relaxed">"{content}"</p>
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-full bg-gradient-to-br from-blue-600 to-blue-800 flex items-center justify-center text-white font-bold shadow-md">
            {name.charAt(0)}
          </div>
          <div>
            <p className="text-sm font-semibold text-foreground">{name}</p>
            <p className="text-xs text-muted-foreground">{role}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

// ===== Index Page =====
function Index() {
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      {/* Header / Navbar */}
      <header className="border-b border-border/50 sticky top-0 z-50 backdrop-blur-xl bg-background/90 shadow-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          {/* Logo */}
          <div className="flex items-center gap-3 animate-slideInLeft">
            <span className="inline-flex items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-blue-800 p-2.5 shadow-lg">
              <ShieldCheck className="h-6 w-6 text-white" aria-hidden="true" />
            </span>
            <span className="text-xl font-extrabold tracking-tight bg-gradient-to-r from-blue-700 to-blue-900 bg-clip-text text-transparent">RoadGuard</span>
          </div>
          {/* Navigation */}
          <nav className="flex items-center gap-3 animate-slideInRight">
            <Button
              variant="outline"
              asChild
              className="border-border bg-transparent hover:bg-muted transition-all hover:scale-105 font-semibold"
            >
              <Link to="/login">Sign In</Link>
            </Button>
            <Button asChild className="bg-gradient-to-r from-blue-600 to-blue-800 text-white hover:from-blue-700 hover:to-blue-900 shadow-lg hover:shadow-xl transition-all hover:scale-105 font-semibold btn-3d">
              <Link to="/signup/user">Get Started</Link>
            </Button>
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-grow">
        
        {/* Hero Section */}
        <section className="relative border-b border-border/50 bg-gradient-to-br from-blue-950/20 via-background to-yellow-500/5 overflow-hidden">
          {/* Animated Background Elements */}
          <div className="absolute inset-0 overflow-hidden pointer-events-none">
            <div className="absolute top-0 left-1/4 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl animate-pulse" />
            <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-yellow-500/10 rounded-full blur-3xl animate-pulse" style={{animationDelay: '1s'}} />
          </div>
          
          <div className="relative mx-auto max-w-7xl px-6 py-16 md:py-28">
            <div className="grid items-center gap-12 lg:grid-cols-2">
              {/* Hero Text */}
              <div className="space-y-8 animate-slideInLeft">
                <div className="inline-flex items-center gap-2 rounded-full bg-blue-600/10 px-4 py-2 border border-blue-600/20">
                  <Sparkles className="h-4 w-4 text-blue-600" />
                  <span className="text-sm font-semibold text-blue-600">Trusted by 10,000+ Users</span>
                </div>
                
                <h1 className="text-balance text-5xl font-black leading-tight md:text-7xl">
                  Roadside Help <br />
                  <span className="bg-gradient-to-r from-yellow-500 via-yellow-400 to-yellow-600 bg-clip-text text-transparent animate-gradient">When You Need It</span>
                </h1>
                
                <p className="text-pretty text-lg md:text-xl text-muted-foreground max-w-xl leading-relaxed">
                  Get immediate assistance for battery jumps, tire changes, fuel delivery, and towing. 
                  Trusted mechanics are ready to help <span className="font-bold text-foreground">24/7</span> with live tracking and quick response.
                </p>
                
                <div className="flex flex-wrap items-center gap-4">
                  <Button size="lg" asChild className="bg-gradient-to-r from-yellow-500 to-yellow-600 text-black hover:from-yellow-400 hover:to-yellow-500 shadow-xl hover:shadow-2xl transition-all hover:scale-105 font-bold text-lg px-8 py-6 btn-3d glow-effect group">
                    <Link to="/signup/user">
                      <AlertTriangle className="mr-2 h-5 w-5 animate-pulse-glow" />
                      Request Help Now
                      <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
                    </Link>
                  </Button>
                  <Button
                    size="lg"
                    variant="outline"
                    asChild
                    className="border-2 border-blue-600 bg-transparent text-foreground hover:bg-blue-600/10 shadow-lg hover:shadow-xl transition-all hover:scale-105 font-bold text-lg px-8 py-6 btn-3d"
                  >
                    <Link to="/signup/worker">
                      <Wrench className="mr-2 h-5 w-5" />
                      Join as Mechanic
                    </Link>
                  </Button>
                </div>

                {/* Metrics */}
                <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <Metric icon={Clock} label="Avg Response" value="15–30 min" />
                  <Metric icon={MapPin} label="Mechanics Online" value="18 nearby" />
                  <Metric icon={CheckCircle2} label="Success Rate" value="99.8%" />
                </div>
              </div>

              {/* Map-like Preview with Animation */}
              <div className="animate-slideInRight">
                <Card className="border-border/50 bg-gradient-to-br from-card to-card/80 shadow-2xl hover:shadow-3xl transition-all duration-500 backdrop-blur-sm overflow-hidden animate-float">
                  <CardContent className="p-6">
                    <div className="overflow-hidden rounded-xl border-2 border-border/50 shadow-inner relative">
                      <img
                        src={Icon}
                        alt="Live map preview with route and nearby providers"
                        className="h-auto w-full object-cover"
                      />
                      {/* Overlay indicators */}
                      <div className="absolute top-4 left-4 bg-black/60 backdrop-blur-md rounded-lg px-3 py-2 flex items-center gap-2">
                        <span className="inline-flex h-2 w-2 rounded-full bg-green-500 animate-pulse-glow" />
                        <span className="text-xs font-semibold text-white">Live Tracking Active</span>
                      </div>
                    </div>
                    <div className="mt-4 flex items-center justify-between gap-4 text-sm">
                      <div className="flex items-center gap-2">
                        <span className="inline-flex h-3 w-3 rounded-full bg-red-500 animate-pulse-glow" aria-hidden="true" />
                        <span className="font-medium text-muted-foreground">SOS Active</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="inline-flex h-3 w-3 rounded-full bg-yellow-500 animate-pulse-glow" aria-hidden="true" />
                        <span className="font-medium text-muted-foreground">Nearby Mechanics</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="inline-flex h-3 w-3 rounded-full bg-blue-500 animate-pulse-glow" aria-hidden="true" />
                        <span className="font-medium text-muted-foreground">Your Location</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section className="mx-auto max-w-7xl px-6 py-20">
          <div className="text-center mb-16 animate-fadeIn">
            <h2 className="text-4xl md:text-5xl font-black mb-4">
              Why Choose <span className="bg-gradient-to-r from-blue-600 to-blue-800 bg-clip-text text-transparent">RoadGuard</span>?
            </h2>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">Experience the next generation of roadside assistance with cutting-edge technology</p>
          </div>
          <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-4">
            <Feature
              icon={AlertTriangle}
              title="Real-Time SOS"
              desc="Trigger assistance instantly with high-visibility alerts and continuous status updates."
            />
            <Feature
              icon={MapPin}
              title="Nearby Mechanics"
              desc="We automatically locate trusted providers close to you for faster response."
            />
            <Feature
              icon={Brain}
              title="Predictive AI"
              desc="AI recommends the best providers based on proximity, ratings, and availability."
            />
            <Feature
              icon={Wrench}
              title="DIY Quick Fixes"
              desc="Guided checklists for minor issues to get you moving safely if you can self-resolve."
            />
          </div>
        </section>

        {/* Services Grid */}
        <section className="border-y border-border/50 bg-gradient-to-b from-muted/20 via-muted/30 to-muted/20">
          <div className="mx-auto max-w-7xl px-6 py-20">
            <div className="text-center mb-16 animate-fadeIn">
              <h2 className="text-4xl font-black md:text-5xl mb-4">Services We Provide</h2>
              <p className="mx-auto max-w-2xl text-lg text-muted-foreground">
                From jump starts to towing, we’ve got you covered — day or night.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {[
                { label: "Battery Jump", icon: Zap },
                { label: "Tire Change", icon: Wrench },
                { label: "Fuel Delivery", icon: Car },
                { label: "Towing Service", icon: Navigation },
                { label: "Lockout Help", icon: ShieldCheck },
                { label: "Engine Diagnostics", icon: Brain },
                { label: "Emergency Repairs", icon: AlertTriangle },
                { label: "24/7 Support", icon: Clock },
              ].map((item, i) => (
                <div
                  key={i}
                  className="group relative overflow-hidden rounded-2xl border border-border/50 bg-gradient-to-br from-card to-card/80 px-6 py-5 hover:shadow-2xl hover:scale-105 transition-all duration-300 backdrop-blur-sm"
                >
                  <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 to-yellow-500/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                  <div className="relative flex items-center gap-4">
                    <span className="inline-flex items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-blue-800 p-3 shadow-lg group-hover:shadow-xl group-hover:scale-110 transition-all">
                      <item.icon className="h-6 w-6 text-white" aria-hidden="true" />
                    </span>
                    <span className="text-base font-bold text-foreground">{item.label}</span>
                  </div>
                  <div className="absolute top-4 right-4">
                    <span
                      className="inline-flex h-2.5 w-2.5 rounded-full bg-green-500 opacity-60 group-hover:opacity-100 animate-pulse-glow transition-opacity"
                      aria-hidden="true"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Trust Badges Section */}
        <section className="mx-auto max-w-7xl px-6 py-20">
          <div className="text-center mb-16 animate-fadeIn">
            <h2 className="text-4xl font-black md:text-5xl mb-4">
              Trusted by <span className="bg-gradient-to-r from-yellow-500 to-yellow-600 bg-clip-text text-transparent">Thousands</span>
            </h2>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">Your safety and satisfaction are our top priorities</p>
          </div>
          
          {/* Trust Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-12">
            <div className="text-center p-6 rounded-2xl bg-gradient-to-br from-blue-600/10 to-blue-800/10 border border-blue-600/20 backdrop-blur-sm">
              <div className="text-4xl font-black text-blue-600 mb-2">10K+</div>
              <div className="text-sm font-semibold text-muted-foreground">Happy Users</div>
            </div>
            <div className="text-center p-6 rounded-2xl bg-gradient-to-br from-yellow-500/10 to-yellow-600/10 border border-yellow-500/20 backdrop-blur-sm">
              <div className="text-4xl font-black text-yellow-600 mb-2">500+</div>
              <div className="text-sm font-semibold text-muted-foreground">Verified Mechanics</div>
            </div>
            <div className="text-center p-6 rounded-2xl bg-gradient-to-br from-green-500/10 to-green-600/10 border border-green-500/20 backdrop-blur-sm">
              <div className="text-4xl font-black text-green-600 mb-2">99.8%</div>
              <div className="text-sm font-semibold text-muted-foreground">Success Rate</div>
            </div>
            <div className="text-center p-6 rounded-2xl bg-gradient-to-br from-purple-500/10 to-purple-600/10 border border-purple-500/20 backdrop-blur-sm">
              <div className="text-4xl font-black text-purple-600 mb-2">24/7</div>
              <div className="text-sm font-semibold text-muted-foreground">Available</div>
            </div>
          </div>

          <div className="grid gap-8 md:grid-cols-3">
            <Card className="border-border/50 bg-gradient-to-br from-card to-card/80 shadow-lg hover:shadow-2xl transition-all duration-300">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-3 text-foreground text-xl">
                  <div className="rounded-xl bg-gradient-to-br from-blue-600 to-blue-800 p-3 shadow-lg">
                    <ShieldCheck className="h-6 w-6 text-white" aria-hidden="true" />
                  </div>
                  Vetted & Insured
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Every mechanic is thoroughly verified, rated, and fully insured for your safety and complete peace of mind.
                </p>
              </CardContent>
            </Card>

            <Card className="border-border/50 bg-gradient-to-br from-card to-card/80 shadow-lg hover:shadow-2xl transition-all duration-300">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-3 text-foreground text-xl">
                  <div className="rounded-xl bg-gradient-to-br from-yellow-500 to-yellow-600 p-3 shadow-lg">
                    <Clock className="h-6 w-6 text-white" aria-hidden="true" />
                  </div>
                  Faster Response
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Smart AI dispatching dramatically reduces waiting time with accurate live ETAs and real-time tracking.
                </p>
              </CardContent>
            </Card>

            <Card className="border-border/50 bg-gradient-to-br from-card to-card/80 shadow-lg hover:shadow-2xl transition-all duration-300">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-3 text-foreground text-xl">
                  <div className="rounded-xl bg-gradient-to-br from-purple-600 to-purple-800 p-3 shadow-lg">
                    <Brain className="h-6 w-6 text-white" aria-hidden="true" />
                  </div>
                  AI-Powered
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Get intelligent data-driven recommendations for the most reliable and nearby service providers.
                </p>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* Testimonials Section */}
        <section className="border-y border-border/50 bg-gradient-to-b from-blue-950/10 via-background to-blue-950/10">
          <div className="mx-auto max-w-7xl px-6 py-20">
            <div className="text-center mb-16 animate-fadeIn">
              <h2 className="text-4xl font-black md:text-5xl mb-4">What Our Users Say</h2>
              <p className="text-lg text-muted-foreground max-w-2xl mx-auto">Real stories from real people who trust RoadGuard</p>
            </div>
            <div className="grid gap-8 md:grid-cols-3">
              <Testimonial
                name="Sarah Johnson"
                role="Daily Commuter"
                content="Got a flat tire on the highway at night. RoadGuard connected me with a mechanic in under 15 minutes. Absolutely lifesaving service!"
                rating={5}
              />
              <Testimonial
                name="Michael Chen"
                role="Delivery Driver"
                content="I use RoadGuard for my fleet. The real-time tracking and quick response times have saved us hours of downtime. Highly recommend!"
                rating={5}
              />
              <Testimonial
                name="Emily Rodriguez"
                role="Parent"
                content="Battery died while taking kids to school. The mechanic arrived quickly and was very professional. Peace of mind when you need it most."
                rating={5}
              />
            </div>
          </div>
        </section>

        {/* Final CTA */}
        <section className="relative border-t border-border/50 bg-gradient-to-br from-red-950/20 via-background to-yellow-500/10 overflow-hidden">
          <div className="absolute inset-0 overflow-hidden pointer-events-none">
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-red-500/5 rounded-full blur-3xl animate-pulse" />
          </div>
          <div className="relative mx-auto max-w-7xl px-6 py-24">
            <div className="mx-auto max-w-4xl rounded-3xl border-2 border-red-500/20 bg-gradient-to-br from-card via-card to-red-950/5 p-12 md:p-16 text-center shadow-2xl backdrop-blur-sm">
              <div className="inline-flex items-center justify-center mb-6">
                <div className="rounded-full bg-gradient-to-br from-red-600 to-red-800 p-4 shadow-xl animate-pulse-glow">
                  <AlertTriangle className="h-12 w-12 text-white" />
                </div>
              </div>
              <h3 className="text-4xl md:text-6xl font-black mb-6">
                Stuck on the <span className="bg-gradient-to-r from-red-500 to-red-700 bg-clip-text text-transparent">Road</span>?
              </h3>
              <p className="mx-auto max-w-2xl text-muted-foreground text-xl md:text-2xl leading-relaxed mb-10">
                Don't panic. Help is just a tap away. Share your location and connect with a <span className="font-bold text-foreground">trusted, verified mechanic</span> in minutes.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
                <Button size="lg" asChild className="bg-gradient-to-r from-red-600 to-red-700 text-white hover:from-red-500 hover:to-red-600 shadow-2xl hover:shadow-3xl transition-all hover:scale-110 font-black text-xl px-12 py-8 btn-3d glow-effect group">
                  <Link to="/signup">
                    <AlertTriangle className="mr-3 h-6 w-6 animate-pulse-glow" />
                    SOS — Request Help Now
                    <ArrowRight className="ml-3 h-6 w-6 group-hover:translate-x-2 transition-transform" />
                  </Link>
                </Button>
                <Button size="lg" variant="outline" asChild className="border-2 border-border bg-card/50 hover:bg-card shadow-lg hover:shadow-xl transition-all hover:scale-105 font-bold text-lg px-8 py-8">
                  <Link to="/login">
                    <Phone className="mr-2 h-5 w-5" />
                    Contact Support
                  </Link>
                </Button>
              </div>
              <div className="mt-10 flex items-center justify-center gap-8 text-sm text-muted-foreground">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5 text-green-600" />
                  <span>No Hidden Fees</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5 text-green-600" />
                  <span>Verified Mechanics</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5 text-green-600" />
                  <span>Live Tracking</span>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-border/50 bg-gradient-to-b from-muted/30 to-muted/50">
        <div className="mx-auto max-w-7xl px-6 py-12">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
            {/* Brand */}
            <div className="col-span-1 md:col-span-2">
              <div className="flex items-center gap-3 mb-4">
                <span className="inline-flex items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-blue-800 p-2.5 shadow-lg">
                  <ShieldCheck className="h-6 w-6 text-white" aria-hidden="true" />
                </span>
                <span className="text-2xl font-extrabold bg-gradient-to-r from-blue-700 to-blue-900 bg-clip-text text-transparent">RoadGuard</span>
              </div>
              <p className="text-sm text-muted-foreground leading-relaxed max-w-md">
                Safe, reliable roadside assistance powered by AI. Built for drivers who need help, trusted by mechanics who provide it.
              </p>
            </div>
            
            {/* Quick Links */}
            <div>
              <h4 className="font-bold text-foreground mb-4">Quick Links</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li><Link to="/about" className="hover:text-foreground transition-colors">About Us</Link></li>
                <li><Link to="/services" className="hover:text-foreground transition-colors">Services</Link></li>
                <li><Link to="/pricing" className="hover:text-foreground transition-colors">Pricing</Link></li>
                <li><Link to="/contact" className="hover:text-foreground transition-colors">Contact</Link></li>
              </ul>
            </div>
            
            {/* For Mechanics */}
            <div>
              <h4 className="font-bold text-foreground mb-4">For Mechanics</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li><Link to="/signup/worker" className="hover:text-foreground transition-colors">Join as Mechanic</Link></li>
                <li><Link to="/how-it-works" className="hover:text-foreground transition-colors">How It Works</Link></li>
                <li><Link to="/earnings" className="hover:text-foreground transition-colors">Earnings</Link></li>
                <li><Link to="/support" className="hover:text-foreground transition-colors">Support</Link></li>
              </ul>
            </div>
          </div>
          
          <div className="border-t border-border/50 pt-8 flex flex-col md:flex-row justify-between items-center gap-4">
            <p className="text-sm text-muted-foreground">
              © 2024 RoadGuard. All rights reserved.
            </p>
            <div className="flex items-center gap-6 text-sm text-muted-foreground">
              <Link to="/privacy" className="hover:text-foreground transition-colors">Privacy Policy</Link>
              <Link to="/terms" className="hover:text-foreground transition-colors">Terms of Service</Link>
              <Link to="/cookies" className="hover:text-foreground transition-colors">Cookies</Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}

export default Index;
