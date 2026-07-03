"use client";

import { useState, useEffect, useRef } from "react";
import { gsap } from "gsap";
import confetti from "canvas-confetti";

interface Tile {
  id: number;
  type: "mahjong" | "keyla";
  imagePath: string;
  label: string;
}

const MAHJONG_IMAGES = [
  { path: "/images/tiles/tile1.png" },
  { path: "/images/tiles/tile2.png" },
  { path: "/images/tiles/tile3.png" },
  { path: "/images/tiles/tile4.png" },
  { path: "/images/tiles/tile5.png" },
];

export default function MahjongSpinGame() {
  const [isOpened, setIsOpened] = useState<boolean>(false);
  const [spinCount, setSpinCount] = useState<number>(0);
  const [isSpinning, setIsSpinning] = useState<boolean>(false);
  const [showJackpot, setShowJackpot] = useState<boolean>(false);
  
  // State baru untuk mendeteksi apakah audio pembuka sudah berhasil diputar
  const [audioActivated, setAudioActivated] = useState<boolean>(false);

  const [grid, setGrid] = useState<Tile[][]>([]);
  const columnsRef = useRef<HTMLDivElement[]>([]);
  const marqueeTopRef = useRef<HTMLDivElement>(null);
  const marqueeBottomRef = useRef<HTMLDivElement>(null);
  
  const openingAudioRef = useRef<HTMLAudioElement | null>(null);
  const gameAudioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    generateGrid(false);

    // 1. Inisialisasi Audio Opening
    openingAudioRef.current = new Audio("/audio/opening-music.mp3");
    openingAudioRef.current.loop = true;
    openingAudioRef.current.volume = 0.5;

    // 2. Inisialisasi Audio Game Utama
    gameAudioRef.current = new Audio("/audio/bg-music.mp3");
    gameAudioRef.current.loop = true;
    gameAudioRef.current.volume = 0.4;

    return () => {
      if (openingAudioRef.current) openingAudioRef.current.pause();
      if (gameAudioRef.current) gameAudioRef.current.pause();
    };
  }, []);

  // Fungsi mengaktifkan audio saat user menyentuh/mengklik layar pertama kali
  const activateOpeningAudio = () => {
    if (openingAudioRef.current && !audioActivated) {
      openingAudioRef.current.play()
        .then(() => {
          setAudioActivated(true);
        })
        .catch((err) => {
          console.log("Browser masih memblokir audio:", err);
        });
    }
  };

  const generateGrid = (forceWin = false) => {
    const newGrid: Tile[][] = [];
    for (let col = 0; col < 5; col++) {
      const columnTiles: Tile[] = [];
      for (let row = 0; row < 55; row++) {
        if (forceWin && row === 2) {
          columnTiles.push({
            id: Math.random(),
            type: "keyla",
            imagePath: "/images/keyla.jpeg",
            label: "KEYLA",
          });
        } else {
          const randomSymbol = MAHJONG_IMAGES[Math.floor(Math.random() * MAHJONG_IMAGES.length)];
          columnTiles.push({
            id: Math.random(),
            type: "mahjong",
            imagePath: randomSymbol.path,
            label: "TILE",
          });
        }
      }
      newGrid.push(columnTiles);
    }
    setGrid(newGrid);
  };

  // Berpindah ke game utama dan ganti musik
  const handleStartGame = (e: React.MouseEvent) => {
    e.stopPropagation();

    // Hentikan musik opening
    if (openingAudioRef.current) {
      openingAudioRef.current.pause();
      openingAudioRef.current.currentTime = 0;
    }

    // Mainkan musik game utama
    if (gameAudioRef.current && gameAudioRef.current.paused) {
      gameAudioRef.current.play().catch((err) => {
        console.log("Gagal memutar musik utama game:", err);
      });
    }

    setIsOpened(true);
  };

  const handleSpin = () => {
    if (isSpinning || spinCount >= 4) return;

    setIsSpinning(true);
    const nextSpinCount = spinCount + 1;
    setSpinCount(nextSpinCount);

    generateGrid(nextSpinCount === 4);

    columnsRef.current.forEach((colEl, index) => {
      if (!colEl) return;
      gsap.set(colEl, { y: -3800 });
      gsap.to(colEl, {
        y: 0,
        duration: 8.5 + index * 0.4,
        ease: "power3.out",
        onComplete: () => {
          if (index === 4) {
            finalizeSpinResults(nextSpinCount);
          }
        },
      });
    });
  };

  const finalizeSpinResults = (currentSpin: number) => {
    if (currentSpin === 4) {
      setTimeout(() => {
        setShowJackpot(true);
        triggerConfetti();

        setTimeout(() => {
          if (marqueeTopRef.current) {
            gsap.to(marqueeTopRef.current, {
              xPercent: -50,
              duration: 15,
              ease: "none",
              repeat: -1,
            });
          }
          if (marqueeBottomRef.current) {
            gsap.fromTo(marqueeBottomRef.current, 
              { xPercent: -50 },
              {
                xPercent: 0,
                duration: 15,
                ease: "none",
                repeat: -1,
              }
            );
          }
        }, 100);

      }, 200);
    } else {
      setIsSpinning(false);
    }
  };

  const triggerConfetti = () => {
    const duration = 6 * 1000;
    const animationEnd = Date.now() + duration;
    const interval: any = setInterval(() => {
      const timeLeft = animationEnd - Date.now();
      if (timeLeft <= 0) return clearInterval(interval);
      confetti({ particleCount: 40, spread: 100, origin: { x: 0.1, y: 0.8 } });
      confetti({ particleCount: 40, spread: 100, origin: { x: 0.9, y: 0.8 } });
    }, 300);
  };

  const MarqueeTextGroup = () => (
    <>
      <span>HAPPY BIRTHDAY KEYLA</span>
      <span>HAPPY BIRTHDAY KEYLA</span>
      <span>HAPPY BIRTHDAY KEYLA</span>
      <span>HAPPY BIRTHDAY KEYLA</span>
    </>
  );

  // 1. LAYER AWAL / OPENING SCREEN
  if (!isOpened) {
    return (
      <div className="fixed inset-0 z-50 flex flex-col items-center justify-end pb-16 overflow-hidden bg-black animate-fade-in">
        {/* Gambar Latar Belakang Opening */}
        <div className="absolute inset-0 bg-[url('/images/opening.png')] bg-cover bg-center" />
        
        {/* Trik: Invisible Click Layer untuk memicu audio dari syarat browser */}
        {!audioActivated && (
          <div 
            onClick={activateOpeningAudio}
            onTouchStart={activateOpeningAudio}
            className="absolute inset-0 z-30 bg-transparent cursor-pointer"
          />
        )}

        {/* Tombol Buka Hadiah */}
        <button
          onClick={handleStartGame}
          className="relative z-10 px-14 py-4 bg-gradient-to-r from-yellow-400 via-amber-400 to-yellow-500 text-purple-950 font-black text-2xl rounded-2xl shadow-[0_10px_30px_rgba(245,158,11,0.6)] hover:scale-105 active:scale-95 hover:brightness-110 transition-all uppercase tracking-wider border-b-4 border-amber-700 animate-bounce"
        >
          BUKA HADIAH
        </button>
      </div>
    );
  }

  // 2. LAYER GAME UTAMA
  return (
    <main className="relative min-h-screen w-full bg-[#0d1124] flex flex-col items-center justify-center p-4 overflow-hidden text-white font-sans">
      
      <div className="absolute inset-0 bg-[url('/images/bg-mahjong.png')] bg-cover bg-center opacity-25 pointer-events-none" />

      <div className="relative z-10 w-full max-w-lg bg-gradient-to-b from-[#3a1a5e] to-[#1e0a36] rounded-2xl p-4 shadow-[0_0_40px_rgba(0,0,0,0.8)] border-4 border-[#5a2c91]">
        
        <div className="grid grid-cols-5 gap-2 bg-white p-2 rounded-xl h-[400px] overflow-hidden border border-purple-900/50 relative">
          <div className="absolute inset-x-0 top-[162px] h-[82px] bg-yellow-500/10 border-y-2 border-yellow-500/30 pointer-events-none z-20 shadow-[inset_0_0_10px_rgba(234,179,8,0.2)]" />

          {grid.map((column, colIdx) => (
            <div
              key={colIdx}
              ref={(el) => { if (el) columnsRef.current[colIdx] = el; }}
              className="flex flex-col gap-2"
              style={{ willChange: "transform" }}
            >
              {column.map((tile, tileIdx) => (
                <div
                  key={tileIdx}
                  className={`relative h-[74px] w-full flex-shrink-0 rounded-lg shadow-md transition-all select-none p-0 overflow-hidden ${
                    tile.type === "keyla" ? "bg-gradient-to-b from-amber-400 to-yellow-600 p-[3px]" : ""
                  }`}
                >
                  <div className="w-full h-full rounded-md bg-gradient-to-b from-stone-50 via-white to-stone-200 border-b-[4px] border-stone-300 flex flex-col items-center justify-center shadow-inner overflow-hidden">
                    {tile.type === "keyla" ? (
                      <div className="flex flex-col items-center justify-center w-full h-full bg-amber-50/70 rounded-md animate-pulse p-0.5">
                        <div className="w-11 h-11 rounded-full border-2 border-amber-500 overflow-hidden bg-amber-100 flex items-center justify-center shadow-md">
                          <img src={tile.imagePath} alt="Keyla" className="object-cover w-full h-full select-none" />
                        </div>
                        <span className="text-[9px] font-black text-amber-900 tracking-tighter mt-0.5 uppercase">
                          {tile.label}
                        </span>
                      </div>
                    ) : (
                      <div className="w-full h-full flex items-center justify-center overflow-hidden">
                        <img src={tile.imagePath} alt="Mahjong Tile" className="w-full h-full object-cover select-none" />
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ))}
        </div>

        <div className="mt-4 flex justify-center items-center bg-black/40 rounded-xl p-3 border border-purple-500/20">
          <button
            onClick={handleSpin}
            disabled={isSpinning || spinCount >= 4}
            className={`w-full max-w-xs py-3.5 rounded-xl font-extrabold text-xl tracking-wider uppercase shadow-md active:scale-95 transition-all ${
              isSpinning || spinCount >= 4
                ? "bg-zinc-700 text-zinc-400 cursor-not-allowed border-b-0"
                : "bg-gradient-to-r from-yellow-400 to-amber-500 text-purple-950 font-black hover:brightness-110 border-b-4 border-amber-700 shadow-[0_4px_12px_rgba(245,158,11,0.4)]"
            }`}
          >
            {isSpinning ? "SPINNING..." : spinCount >= 4 ? "FINISH" : "SPIN"}
          </button>
        </div>
      </div>

      {/* LAYER KEJUTAN JACKPOT */}
      {showJackpot && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-between py-6 px-0 overflow-hidden animate-fade-in">
          
          <div className="absolute inset-0 bg-[url('/images/bg-win.png')] bg-cover bg-center" />
          <div className="absolute inset-0 bg-black/20 pointer-events-none z-0" />

          {/* Marquee Atas */}
          <div className="w-full overflow-hidden whitespace-nowrap border-y border-yellow-400/30 py-3 bg-black/60 backdrop-blur-sm z-10 flex">
            <div 
              ref={marqueeTopRef} 
              className="flex gap-16 whitespace-nowrap text-2xl md:text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-yellow-300 via-amber-400 to-yellow-300 tracking-widest uppercase drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)] will-change-transform"
            >
              <MarqueeTextGroup />
              <MarqueeTextGroup />
            </div>
          </div>
          
          {/* Frame Utama Gambar */}
          <div className="relative w-full max-w-2xl aspect-[4/3] rounded-2xl overflow-hidden shadow-[0_0_60px_rgba(0,0,0,0.65)] border-4 border-yellow-400/60 my-auto z-10 transform scale-95 md:scale-100">
            <img 
              src="/images/keyla-birthday.png" 
              alt="Happy Birthday Keyla" 
              className="w-full h-full object-cover select-none"
            />
          </div>

          {/* Marquee Bawah */}
          <div className="w-full overflow-hidden whitespace-nowrap border-y border-yellow-400/30 py-3 bg-black/60 backdrop-blur-sm z-10 mb-4 flex">
            <div 
              ref={marqueeBottomRef} 
              className="flex gap-16 whitespace-nowrap text-2xl md:text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-400 tracking-widest uppercase drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)] will-change-transform"
            >
              <MarqueeTextGroup />
              <MarqueeTextGroup />
            </div>
          </div>

          <button
            onClick={() => {
              setIsSpinning(false);
              setShowJackpot(false);
            }}
            className="px-12 py-4 bg-gradient-to-r from-yellow-400 to-amber-500 text-purple-950 font-black rounded-xl shadow-[0_6px_20px_rgba(0,0,0,0.5)] hover:brightness-110 active:scale-95 transition-all text-sm uppercase tracking-widest border-b-4 border-amber-700 z-10"
          >
            CLOSE
          </button>
        </div>
      )}
    </main>
  );
}