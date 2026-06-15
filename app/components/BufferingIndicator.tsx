'use client'

import React from 'react'

interface BufferingIndicatorProps {
  message?: string
  fullscreen?: boolean
}

export default function BufferingIndicator({ message = 'Aligning cosmic currents…', fullscreen = false }: BufferingIndicatorProps) {
  const containerClass = fullscreen 
    ? "min-h-screen w-screen flex flex-col items-center justify-center py-12 px-4 relative overflow-hidden bg-[#faf7f0] text-zinc-800 select-none"
    : "min-h-[450px] w-full flex flex-col items-center justify-center py-12 px-4 relative overflow-hidden bg-[#faf7f0] text-zinc-800 rounded-3xl border border-zinc-200/50 shadow-2xl select-none"

  return (
    <div className={containerClass}>
      {/* Subtle paper-like grain overlay */}
      <div 
        className="absolute inset-0 opacity-[0.12] pointer-events-none mix-blend-multiply" 
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")`
        }}
      />

      {/* Floating soft gold/cream glow behind symbols */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[400px] h-[400px] bg-gradient-to-tr from-amber-200/20 via-orange-100/10 to-emerald-100/20 rounded-full blur-[100px] pointer-events-none" />

      {/* 3 Premium Crafted Symbols Container */}
      <div className="flex items-center justify-center gap-6 md:gap-14 relative z-10 mb-10 flex-wrap">
        
        {/* Symbol 1: Dragonfly */}
        <div className="flex flex-col items-center animate-pulse duration-[2500ms] delay-0">
          <div className="w-24 h-24 md:w-32 md:h-32 rounded-full flex items-center justify-center bg-[#faf7f0] relative shadow-[3px_6px_18px_rgba(139,90,43,0.12),-2px_-2px_8px_rgba(255,255,255,0.8)] border border-white/40">
            {/* Concentric Gold/Brown Rings */}
            <div className="absolute inset-1.5 rounded-full border border-[#8B5A2B]/40" />
            <div className="absolute inset-2.5 rounded-full border-2 border-[#8B5A2B]/70" />
            
            {/* Cyan Dotted Ring */}
            <svg className="absolute inset-0 w-full h-full rotate-45" viewBox="0 0 100 100">
              <circle cx="50" cy="50" r="41" fill="none" stroke="#00b4d8" strokeWidth="2.5" strokeDasharray="1 4" strokeLinecap="round" opacity="0.85" />
            </svg>

            {/* Inner Gold Ring */}
            <div className="absolute inset-4.5 rounded-full border border-[#8B5A2B]/20" />

            {/* Detailed Dragonfly SVG */}
            <svg viewBox="0 0 100 100" className="w-16 h-16 md:w-22 md:h-22 drop-shadow-[2px_3px_5px_rgba(139,90,43,0.25)]" fill="none">
              <defs>
                <linearGradient id="dragonflyWings" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#d4af37" />
                  <stop offset="50%" stopColor="#f3e5ab" />
                  <stop offset="100%" stopColor="#c5a059" />
                </linearGradient>
                <linearGradient id="dragonflyBody" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#ec4899" />
                  <stop offset="30%" stopColor="#10b981" />
                  <stop offset="100%" stopColor="#047857" />
                </linearGradient>
              </defs>
              
              {/* Antennae */}
              <path d="M47 24 Q44 20 41 22" stroke="#8b5a2b" strokeWidth="1.5" strokeLinecap="round" />
              <path d="M53 24 Q56 20 59 22" stroke="#8b5a2b" strokeWidth="1.5" strokeLinecap="round" />
              <circle cx="41" cy="22" r="1.2" fill="#8b5a2b" />
              <circle cx="59" cy="22" r="1.2" fill="#8b5a2b" />

              {/* Braided/Beaded Body */}
              <path d="M50 25 Q50 55 50 82" stroke="url(#dragonflyBody)" strokeWidth="4.5" strokeLinecap="round" />
              
              {/* Central Pink Gemstone */}
              <circle cx="50" cy="35" r="4.5" fill="#db2777" stroke="#9d174d" strokeWidth="1" />
              <circle cx="49" cy="34" r="1.5" fill="#fbcfe8" opacity="0.7" />

              {/* Upper Wings (Filigree Details) */}
              <path d="M50 35 C15 20, 12 40, 50 42" stroke="url(#dragonflyWings)" strokeWidth="2" fill="url(#dragonflyWings)" fillOpacity="0.1" />
              <path d="M50 35 C85 20, 88 40, 50 42" stroke="url(#dragonflyWings)" strokeWidth="2" fill="url(#dragonflyWings)" fillOpacity="0.1" />
              {/* Wing internal patterns */}
              <path d="M22 28 C30 28, 40 33, 48 36" stroke="#c5a059" strokeWidth="0.8" />
              <path d="M78 28 C70 28, 60 33, 52 36" stroke="#c5a059" strokeWidth="0.8" />

              {/* Lower Wings */}
              <path d="M50 38 C20 32, 18 50, 50 47" stroke="url(#dragonflyWings)" strokeWidth="1.8" fill="url(#dragonflyWings)" fillOpacity="0.08" />
              <path d="M50 38 C80 32, 82 50, 50 47" stroke="url(#dragonflyWings)" strokeWidth="1.8" fill="url(#dragonflyWings)" fillOpacity="0.08" />
              <path d="M28 39 C34 40, 42 42, 48 44" stroke="#c5a059" strokeWidth="0.8" />
              <path d="M72 39 C66 40, 58 42, 52 44" stroke="#c5a059" strokeWidth="0.8" />
            </svg>
          </div>
          <span className="text-[9px] uppercase tracking-widest text-[#8B5A2B] font-semibold mt-3">Transition</span>
        </div>

        {/* Symbol 2: Lotus */}
        <div className="flex flex-col items-center animate-pulse duration-[2500ms] delay-500">
          <div className="w-28 h-28 md:w-36 md:h-36 rounded-full flex items-center justify-center bg-[#faf7f0] relative shadow-[4px_8px_22px_rgba(139,90,43,0.15),-2px_-2px_10px_rgba(255,255,255,0.8)] border border-white/50 z-10 transform scale-105">
            {/* Concentric Gold/Brown Rings */}
            <div className="absolute inset-1.5 rounded-full border border-[#8B5A2B]/40" />
            <div className="absolute inset-2.5 rounded-full border-2 border-[#8B5A2B]/70" />
            
            {/* Cyan Dotted Ring */}
            <svg className="absolute inset-0 w-full h-full rotate-12" viewBox="0 0 100 100">
              <circle cx="50" cy="50" r="41" fill="none" stroke="#00b4d8" strokeWidth="2.5" strokeDasharray="1 4" strokeLinecap="round" opacity="0.85" />
            </svg>

            {/* Inner Gold Ring */}
            <div className="absolute inset-4.5 rounded-full border border-[#8B5A2B]/20" />

            {/* Detailed Lotus SVG */}
            <svg viewBox="0 0 100 100" className="w-20 h-20 md:w-26 md:h-26 drop-shadow-[2px_4px_6px_rgba(139,90,43,0.3)]" fill="none">
              <defs>
                <linearGradient id="lotusPetals" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#db2777" />
                  <stop offset="50%" stopColor="#be185d" />
                  <stop offset="100%" stopColor="#9d174d" />
                </linearGradient>
                <linearGradient id="centerGeometry" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#d4af37" />
                  <stop offset="100%" stopColor="#aa7c11" />
                </linearGradient>
              </defs>

              {/* Background Lotus Petals */}
              <path d="M50 18 C30 35, 10 55, 30 75 C40 80, 60 80, 70 75 C90 55, 70 35, 50 18 Z" fill="url(#lotusPetals)" fillOpacity="0.15" />

              {/* Symmetric Layered Lotus Petals */}
              {/* Bottom / Side Petals */}
              <path d="M50 78 C25 74, 15 58, 25 48 C35 55, 45 68, 50 78 Z" fill="url(#lotusPetals)" stroke="#9d174d" strokeWidth="1" />
              <path d="M50 78 C75 74, 85 58, 75 48 C65 55, 55 68, 50 78 Z" fill="url(#lotusPetals)" stroke="#9d174d" strokeWidth="1" />

              <path d="M50 78 C20 62, 22 42, 34 38 C40 48, 45 64, 50 78 Z" fill="url(#lotusPetals)" stroke="#9d174d" strokeWidth="1" />
              <path d="M50 78 C80 62, 78 42, 66 38 C60 48, 55 64, 50 78 Z" fill="url(#lotusPetals)" stroke="#9d174d" strokeWidth="1" />

              {/* Main Center Petals */}
              <path d="M50 78 C32 50, 32 30, 50 22 C68 30, 68 50, 50 78 Z" fill="url(#lotusPetals)" stroke="#880e4f" strokeWidth="1.2" />
              <path d="M50 78 C38 58, 40 40, 50 32 C60 40, 62 58, 50 78 Z" fill="#f472b6" fillOpacity="0.3" stroke="#be185d" strokeWidth="1" />

              {/* Center Sacred Geometry (Flower of Life details) */}
              <g transform="translate(0, 8)">
                <circle cx="50" cy="50" r="10" stroke="url(#centerGeometry)" strokeWidth="1.2" />
                <circle cx="44" cy="50" r="10" stroke="url(#centerGeometry)" strokeWidth="0.8" opacity="0.7" />
                <circle cx="56" cy="50" r="10" stroke="url(#centerGeometry)" strokeWidth="0.8" opacity="0.7" />
                <circle cx="50" cy="44" r="10" stroke="url(#centerGeometry)" strokeWidth="0.8" opacity="0.7" />
                <circle cx="50" cy="56" r="10" stroke="url(#centerGeometry)" strokeWidth="0.8" opacity="0.7" />
                {/* Central point */}
                <circle cx="50" cy="50" r="2" fill="url(#centerGeometry)" />
              </g>
            </svg>
          </div>
          <span className="text-[10px] uppercase tracking-widest text-[#8B5A2B] font-bold mt-3">Awakening</span>
        </div>

        {/* Symbol 3: Peacock Feather */}
        <div className="flex flex-col items-center animate-pulse duration-[2500ms] delay-1000">
          <div className="w-24 h-24 md:w-32 md:h-32 rounded-full flex items-center justify-center bg-[#faf7f0] relative shadow-[3px_6px_18px_rgba(139,90,43,0.12),-2px_-2px_8px_rgba(255,255,255,0.8)] border border-white/40">
            {/* Concentric Gold/Brown Rings */}
            <div className="absolute inset-1.5 rounded-full border border-[#8B5A2B]/40" />
            <div className="absolute inset-2.5 rounded-full border-2 border-[#8B5A2B]/70" />
            
            {/* Cyan Dotted Ring */}
            <svg className="absolute inset-0 w-full h-full rotate-90" viewBox="0 0 100 100">
              <circle cx="50" cy="50" r="41" fill="none" stroke="#00b4d8" strokeWidth="2.5" strokeDasharray="1 4" strokeLinecap="round" opacity="0.85" />
            </svg>

            {/* Inner Gold Ring */}
            <div className="absolute inset-4.5 rounded-full border border-[#8B5A2B]/20" />

            {/* Detailed Peacock Feather SVG */}
            <svg viewBox="0 0 100 100" className="w-16 h-16 md:w-22 md:h-22 drop-shadow-[2px_3px_5px_rgba(139,90,43,0.25)]" fill="none">
              <defs>
                <linearGradient id="featherOcellus" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#0077b6" />
                  <stop offset="40%" stopColor="#00b4d8" />
                  <stop offset="70%" stopColor="#00f5d4" />
                  <stop offset="100%" stopColor="#ffb703" />
                </linearGradient>
                <linearGradient id="featherStem" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#047857" />
                  <stop offset="100%" stopColor="#8b5a2b" />
                </linearGradient>
                <linearGradient id="goldLeaves" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#aa7c11" />
                  <stop offset="50%" stopColor="#d4af37" />
                  <stop offset="100%" stopColor="#aa7c11" />
                </linearGradient>
              </defs>

              {/* Feather Stem / Shaft */}
              <path d="M50 82 L50 25" stroke="url(#featherStem)" strokeWidth="2.5" strokeLinecap="round" />

              {/* Ocellus (Feather Eye) */}
              <path d="M50 22 C36 26, 34 46, 50 52 C66 46, 64 26, 50 22 Z" fill="url(#featherOcellus)" fillOpacity="0.2" stroke="#0077b6" strokeWidth="1" />
              <path d="M50 28 C42 32, 42 43, 50 46 C58 43, 58 32, 50 28 Z" fill="#0077b6" stroke="#00f5d4" strokeWidth="1" />
              <ellipse cx="50" cy="37" rx="5" ry="4" fill="#ffb703" />
              <circle cx="50" cy="37" r="2.2" fill="#d4af37" />

              {/* Fine Barbs extending outwards */}
              <path d="M50 48 Q35 48, 26 44" stroke="#0096c7" strokeWidth="1" strokeLinecap="round" />
              <path d="M50 48 Q65 48, 74 44" stroke="#0096c7" strokeWidth="1" strokeLinecap="round" />
              <path d="M50 54 Q32 56, 24 50" stroke="#00a896" strokeWidth="1" strokeLinecap="round" />
              <path d="M50 54 Q68 56, 76 50" stroke="#00a896" strokeWidth="1" strokeLinecap="round" />
              <path d="M50 60 Q30 63, 24 58" stroke="#02c39a" strokeWidth="1.2" strokeLinecap="round" />
              <path d="M50 60 Q70 63, 76 58" stroke="#02c39a" strokeWidth="1.2" strokeLinecap="round" />
              <path d="M50 66 Q30 70, 26 66" stroke="#058c42" strokeWidth="1" strokeLinecap="round" />
              <path d="M50 66 Q70 70, 74 66" stroke="#058c42" strokeWidth="1" strokeLinecap="round" />
              <path d="M50 72 Q33 77, 30 74" stroke="#8b5a2b" strokeWidth="1" strokeLinecap="round" />
              <path d="M50 72 Q67 77, 70 74" stroke="#8b5a2b" strokeWidth="1" strokeLinecap="round" />

              {/* Gold Leaves / Wheat Details at the base */}
              <g transform="translate(0, 10)">
                <path d="M50 65 Q40 68, 38 60 Q46 64, 50 65" fill="url(#goldLeaves)" stroke="#aa7c11" strokeWidth="0.5" />
                <path d="M50 65 Q60 68, 62 60 Q54 64, 50 65" fill="url(#goldLeaves)" stroke="#aa7c11" strokeWidth="0.5" />
                <path d="M50 70 Q43 72, 42 66 Q48 69, 50 70" fill="url(#goldLeaves)" stroke="#aa7c11" strokeWidth="0.5" />
                <path d="M50 70 Q57 72, 58 66 Q52 69, 50 70" fill="url(#goldLeaves)" stroke="#aa7c11" strokeWidth="0.5" />
              </g>
            </svg>
          </div>
          <span className="text-[9px] uppercase tracking-widest text-[#8B5A2B] font-semibold mt-3">Wisdom</span>
        </div>

      </div>

      {/* Brand Text: TERRA ET ASTRA ARTISANS */}
      <div className="flex flex-col items-center gap-2 relative z-10 text-center">
        <h4 className="text-sm font-semibold tracking-[0.25em] text-[#8B5A2B] uppercase font-serif">
          Terra et Astra Artisans
        </h4>
        
        {/* Soft elegant message line */}
        <div className="flex items-center gap-2 mt-4 justify-center">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-ping duration-1000" />
          <p className="text-zinc-500 text-xs font-medium uppercase tracking-[0.15em] font-mono">
            {message}
          </p>
        </div>
      </div>
    </div>
  )
}
