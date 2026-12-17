import { Music, Pause, Play, Upload, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { tripData } from '../config/tripData';

const DB_NAME = 'turkey-trip-audio-db';
const STORE_NAME = 'tracks';
const TRACK_KEY = 'custom-mp3';

function openAudioDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(STORE_NAME)) {
        req.result.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function saveTrackBlob(file: File): Promise<void> {
  const db = await openAudioDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put({ blob: file, name: file.name }, TRACK_KEY);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function loadTrackBlob(): Promise<{ blob: Blob; name: string } | null> {
  try {
    const db = await openAudioDB();
    return new Promise((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(TRACK_KEY);
      req.onsuccess = () => resolve(req.result ?? null);
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

async function clearTrackBlob(): Promise<void> {
  try {
    const db = await openAudioDB();
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete(TRACK_KEY);
  } catch {
    // Ignore IDB cleanup errors
  }
}

interface AudioPlayerProps {
  playSignal: number;
  compact?: boolean;
}

export function AudioPlayer({ playSignal, compact = false }: AudioPlayerProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const objectUrlRef = useRef<string | null>(null);
  const synthCtxRef = useRef<AudioContext | null>(null);
  const synthIntervalRef = useRef<number | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [trackName, setTrackName] = useState(tripData.music.defaultTrackTitle);
  const [hasCustomTrack, setHasCustomTrack] = useState(false);
  const [usingAmbientFallback, setUsingAmbientFallback] = useState(false);

  const stopAmbientSynth = useCallback(() => {
    if (synthIntervalRef.current !== null) {
      window.clearInterval(synthIntervalRef.current);
      synthIntervalRef.current = null;
    }
    if (synthCtxRef.current && synthCtxRef.current.state !== 'closed') {
      synthCtxRef.current.suspend().catch(() => {});
    }
  }, []);

  const startAmbientSynth = useCallback(() => {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    if (!synthCtxRef.current) {
      synthCtxRef.current = new AudioCtx();
    }
    const ctx = synthCtxRef.current;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    if (synthIntervalRef.current !== null) return;

    const chords = [
      [349.23, 440.0, 523.25, 659.25],
      [261.63, 329.63, 392.0, 493.88],
      [293.66, 349.23, 440.0, 523.25],
      [233.08, 293.66, 349.23, 440.0],
    ];
    let step = 0;

    const playNote = () => {
      if (!synthCtxRef.current || synthCtxRef.current.state !== 'running') return;
      const now = ctx.currentTime;
      const chord = chords[Math.floor(step / 4) % chords.length];
      const freq = chord[step % chord.length];
      step += 1;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.045, now + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.2);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 2.3);
    };

    playNote();
    synthIntervalRef.current = window.setInterval(playNote, 950);
  }, []);

  useEffect(() => {
    let active = true;
    loadTrackBlob().then((saved) => {
      if (!active || !saved || !audioRef.current) return;
      const url = URL.createObjectURL(saved.blob);
      objectUrlRef.current = url;
      audioRef.current.src = url;
      setTrackName(saved.name.replace(/\.[^/.]+$/, ''));
      setHasCustomTrack(true);
      setUsingAmbientFallback(false);
    });

    return () => {
      active = false;
      stopAmbientSynth();
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
      }
    };
  }, [stopAmbientSynth]);

  const startPlayback = useCallback(async () => {
    const audio = audioRef.current;
    if (!audio) return;

    try {
      stopAmbientSynth();
      await audio.play();
      setIsPlaying(true);
      setUsingAmbientFallback(false);
    } catch {
      startAmbientSynth();
      setUsingAmbientFallback(true);
      setIsPlaying(true);
    }
  }, [startAmbientSynth, stopAmbientSynth]);

  const togglePlay = useCallback(async () => {
    const audio = audioRef.current;
    if (isPlaying) {
      audio?.pause();
      stopAmbientSynth();
      setIsPlaying(false);
    } else {
      await startPlayback();
    }
  }, [isPlaying, startPlayback, stopAmbientSynth]);

  useEffect(() => {
    if (playSignal > 0 && !isPlaying) {
      startPlayback();
    }
  }, [playSignal, isPlaying, startPlayback]);

  // Always auto-play music on mount or on first user gesture (for mobile/Safari autoplay rules)
  useEffect(() => {
    let started = false;
    const tryStart = () => {
      if (started || isPlaying) return;
      started = true;
      startPlayback().catch(() => {
        started = false;
      });
    };

    tryStart();
    window.addEventListener('pointerdown', tryStart, { once: true, passive: true });
    window.addEventListener('keydown', tryStart, { once: true, passive: true });
    return () => {
      window.removeEventListener('pointerdown', tryStart);
      window.removeEventListener('keydown', tryStart);
    };
  }, [isPlaying, startPlayback]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !audioRef.current) return;

    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
    }
    const url = URL.createObjectURL(file);
    objectUrlRef.current = url;
    audioRef.current.src = url;
    setTrackName(file.name.replace(/\.[^/.]+$/, ''));
    setHasCustomTrack(true);
    setUsingAmbientFallback(false);

    await saveTrackBlob(file).catch(() => {});
    await startPlayback();
    e.target.value = '';
  };

  const handleResetDefault = async () => {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
    await clearTrackBlob();
    if (audioRef.current) {
      audioRef.current.src = tripData.music.defaultTrackUrl;
    }
    setHasCustomTrack(false);
    setTrackName(tripData.music.defaultTrackTitle);
    if (isPlaying) {
      await startPlayback();
    }
  };

  return (
    <div
      className={`flex items-center gap-2 rounded-full border-2 border-[#e9dfc9] bg-[#fffaf0]/95 px-2.5 py-1.5 text-xs text-[#1f2740] shadow-[0_6px_20px_rgba(31,39,64,0.1)] backdrop-blur-md ${
        compact ? 'max-w-[235px]' : ''
      }`}
    >
      <audio
        ref={audioRef}
        src={tripData.music.defaultTrackUrl}
        loop
        preload="metadata"
        onError={() => {
          if (isPlaying) {
            startAmbientSynth();
            setUsingAmbientFallback(true);
          }
        }}
      />
      <input
        ref={fileInputRef}
        type="file"
        accept="audio/*"
        onChange={handleFileChange}
        className="hidden"
        aria-label="Upload custom MP3 soundtrack"
      />

      <button
        type="button"
        onClick={togglePlay}
        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#c44b55] text-[#fffaf0] shadow-sm transition hover:bg-[#a23740] active:scale-95"
        aria-label={isPlaying ? 'Pause music' : 'Play music'}
      >
        {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5 translate-x-[1px]" />}
      </button>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1 truncate font-bold text-[#1f2740]">
          <Music className="h-3 w-3 shrink-0 text-[#c44b55]" />
          <span className="truncate">
            {usingAmbientFallback ? 'Cozy Chimes' : trackName}
          </span>
        </div>
      </div>

      <button
        type="button"
        onClick={() => fileInputRef.current?.click()}
        className="flex h-7 shrink-0 items-center gap-1 rounded-full bg-[#f7ece6] px-2.5 text-[11px] font-bold text-[#a23740] transition hover:bg-[#f1ddd6] active:scale-95"
        title="Upload local MP3"
      >
        <Upload className="h-3 w-3" />
        <span className="hidden sm:inline">{hasCustomTrack ? 'Change' : 'MP3'}</span>
      </button>

      {hasCustomTrack && (
        <button
          type="button"
          onClick={handleResetDefault}
          className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[#4a5372] transition hover:bg-[#f1ddd6] hover:text-[#1f2740]"
          title="Reset to default track"
          aria-label="Reset to default track"
        >
          <X className="h-3 w-3" />
        </button>
      )}
    </div>
  );
}
