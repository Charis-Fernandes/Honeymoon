import { Canvas } from '@react-three/fiber';
import {
  CalendarHeart,
  Camera,
  Heart,
  Images,
  Lock,
  Mail,
  Plane,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { Suspense, useCallback, useMemo, useRef, useState } from 'react';
import { AudioPlayer } from './components/AudioPlayer';
import { ControlsHUD, type MovementInput } from './components/ControlsHUD';
import { PhotoGallery, type CapturedPhoto } from './components/PhotoGallery';
import { StoryCard, type StoryCardItem } from './components/StoryCard';
import { tripData, type SceneId } from './config/tripData';
import { BalloonScene } from './scenes/BalloonScene';
import { CafeScene } from './scenes/CafeScene';
import { FlowerScene, type FlowerSpot } from './scenes/FlowerScene';
import { PlaneScene } from './scenes/PlaneScene';

const SCENE_TABS: Array<{ id: SceneId; label: string }> = [
  { id: 'plane', label: 'Flight' },
  { id: 'cafe', label: 'Café' },
  { id: 'flowers', label: 'Flowers' },
  { id: 'balloon', label: 'Cappadocia' },
];

export function App() {
  const [unlocked, setUnlocked] = useState(!tripData.passcode.enabled);
  const [passcodeInput, setPasscodeInput] = useState('');
  const [passcodeError, setPasscodeError] = useState(false);

  const [scene, setScene] = useState<SceneId>('intro');
  const [fading, setFading] = useState(false);
  const [playSignal, setPlaySignal] = useState(0);

  const [distanceKm, setDistanceKm] = useState(tripData.flight.distanceKm);
  const [planeWindowView, setPlaneWindowView] = useState(false);

  const [nearCafeTable, setNearCafeTable] = useState(false);
  const [isSeatedCafe, setIsSeatedCafe] = useState(false);

  const [nearFlowerSpot, setNearFlowerSpot] = useState<FlowerSpot>(null);
  const [isSwinging, setIsSwinging] = useState(false);
  const [isCarrying, setIsCarrying] = useState(false);
  const [isHugging, setIsHugging] = useState(false);

  const [nearBasket, setNearBasket] = useState(false);
  const [inBasket, setInBasket] = useState(false);
  const [altitudeM, setAltitudeM] = useState(0);
  const [summitReached, setSummitReached] = useState(false);

  const [cardOpen, setCardOpen] = useState(false);
  const [cardItems, setCardItems] = useState<StoryCardItem[]>([]);
  const [cardIndex, setCardIndex] = useState(0);

  const [capturedPhotos, setCapturedPhotos] = useState<CapturedPhoto[]>([]);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [shutterFlash, setShutterFlash] = useState(false);

  const inputRef = useRef<MovementInput>({ dx: 0, dz: 0 });
  const canvasDomRef = useRef<HTMLCanvasElement | null>(null);

  const transitionTo = useCallback((nextScene: SceneId) => {
    setFading(true);
    setCardOpen(false);
    window.setTimeout(() => {
      setScene(nextScene);
      setDistanceKm(tripData.flight.distanceKm);
      setPlaneWindowView(false);
      setNearCafeTable(false);
      setIsSeatedCafe(false);
      setNearFlowerSpot(null);
      setIsSwinging(false);
      setIsCarrying(false);
      setIsHugging(false);
      setNearBasket(false);
      setInBasket(false);
      setAltitudeM(0);
      setSummitReached(false);
      window.setTimeout(() => setFading(false), 120);
    }, 300);
  }, []);

  const handleBoardFlight = () => {
    setPlaySignal((s) => s + 1);
    transitionTo('plane');
  };

  const handleSnapPhoto = useCallback(() => {
    const canvas = canvasDomRef.current;
    if (!canvas) return;

    const sceneNames: Record<SceneId, string> = {
      intro: 'Boarding Gate',
      plane: 'Morning Flight',
      cafe: 'Istanbul Café Date',
      flowers: 'Turkish Flower Fields',
      balloon: 'Cappadocia Sunrise',
      ending: 'Cappadocia Sunrise',
    };

    try {
      const dataUrl = canvas.toDataURL('image/png');
      setShutterFlash(true);
      window.setTimeout(() => setShutterFlash(false), 180);

      setCapturedPhotos((prev) => [
        ...prev,
        {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          dataUrl,
          sceneLabel: sceneNames[scene],
          takenAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } catch {
      // Ignore canvas capture errors
    }
  }, [scene]);

  const handleTriggerPlaneMemory = useCallback((idx: number) => {
    const mem = tripData.planeMemories[idx];
    if (!mem) return;
    setCardItems([
      {
        id: mem.id,
        badge: mem.location,
        title: mem.title,
        body: mem.caption,
        photo: mem.photo,
      },
    ]);
    setCardIndex(0);
    setCardOpen(true);
  }, []);

  const handleOpenCafeCards = () => {
    setIsCarrying(false);
    setIsHugging(false);
    setIsSeatedCafe(true);
    setCardItems(
      tripData.cafePrompts.map((p) => ({
        id: p.id,
        badge: p.category,
        title: p.question,
        body: p.note,
        photo: p.photo,
      }))
    );
    setCardIndex(0);
    setCardOpen(true);
  };

  const handleOpenFlowerMemory = () => {
    if (!nearFlowerSpot) return;
    const mem = tripData.flowerMemories[nearFlowerSpot];
    setCardItems([
      {
        id: mem.id,
        badge: mem.location,
        title: mem.title,
        body: mem.caption,
        photo: mem.photo,
      },
    ]);
    setCardIndex(0);
    setCardOpen(true);
  };

  const hudConfig = useMemo(() => {
    if (scene === 'plane') {
      return {
        showJoystick: false,
        actionLabel: planeWindowView ? 'Back to Seats' : 'Look Out Window',
        onAction: () => setPlaneWindowView((v) => !v),
        secondaryActionLabel: null,
        onSecondaryAction: undefined,
        canCarry: false,
        nextLabel: 'Land in Istanbul',
        onNext: () => transitionTo('cafe'),
        hintText: planeWindowView
          ? 'Morning clouds & wing view above the sky'
          : 'Sitting together by the window—tap Look Out Window anytime!',
      };
    }
    if (scene === 'cafe') {
      return {
        showJoystick: !isSeatedCafe,
        actionLabel: isSeatedCafe ? 'Open Date Cards' : nearCafeTable ? 'Sit for Date' : null,
        onAction: handleOpenCafeCards,
        secondaryActionLabel: null,
        onSecondaryAction: undefined,
        canCarry: !isSeatedCafe,
        nextLabel: 'Visit Flower Fields',
        onNext: () => transitionTo('flowers'),
        hintText: isSeatedCafe
          ? 'Flip through the date cards or visit the flower fields'
          : 'Walk up to the tea table to sit across from each other',
      };
    }
    if (scene === 'flowers') {
      if (isSwinging) {
        return {
          showJoystick: false,
          actionLabel: 'Stop Swinging',
          onAction: () => setIsSwinging(false),
          secondaryActionLabel: null,
          onSecondaryAction: undefined,
          canCarry: false,
          nextLabel: 'Fly to Cappadocia',
          onNext: () => transitionTo('balloon'),
          hintText: 'Pushing her on the lavender swing…',
        };
      }
      const actionLabel =
        nearFlowerSpot === 'isparta'
          ? 'Visit Lavanta Garden Cafe'
          : nearFlowerSpot === 'konya'
            ? 'Admire Konya Tulips'
            : null;
      return {
        showJoystick: true,
        actionLabel,
        onAction: handleOpenFlowerMemory,
        secondaryActionLabel: nearFlowerSpot === 'isparta' ? 'Swing Her' : null,
        onSecondaryAction: () => {
          setIsCarrying(false);
          setIsHugging(false);
          setIsSwinging(true);
        },
        canCarry: true,
        nextLabel: 'Fly to Cappadocia',
        onNext: () => transitionTo('balloon'),
        hintText: 'Walk left for Isparta lavender & swing, or right for Konya tulips',
      };
    }
    if (scene === 'balloon') {
      if (inBasket) {
        return {
          showJoystick: false,
          actionLabel: summitReached ? 'Open Final Letter' : null,
          onAction: () => transitionTo('ending'),
          secondaryActionLabel: null,
          onSecondaryAction: undefined,
          canCarry: false,
          nextLabel: summitReached ? null : 'Skip Climb',
          onNext: () => transitionTo('ending'),
          hintText: summitReached
            ? 'Drag to look around the sunrise sky, then open your letter'
            : `Floating over Göreme… ${altitudeM} m (drag to look around)`,
        };
      }
      return {
        showJoystick: true,
        actionLabel: nearBasket ? 'Hop In' : null,
        onAction: () => {
          setIsCarrying(false);
          setIsHugging(false);
          setInBasket(true);
        },
        secondaryActionLabel: null,
        onSecondaryAction: undefined,
        canCarry: true,
        nextLabel: null,
        onNext: undefined,
        hintText: 'Walk up to the wicker basket to hop in',
      };
    }
    return {
      showJoystick: false,
      actionLabel: null,
      onAction: undefined,
      secondaryActionLabel: null,
      onSecondaryAction: undefined,
      canCarry: false,
      nextLabel: null,
      onNext: undefined,
      hintText: null,
    };
  }, [
    scene,
    planeWindowView,
    isSeatedCafe,
    nearCafeTable,
    isSwinging,
    nearFlowerSpot,
    inBasket,
    nearBasket,
    summitReached,
    altitudeM,
    transitionTo,
  ]);

  if (!unlocked) {
    return (
      <main className="flex h-full w-full items-center justify-center bg-[#f6efe1] p-6">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (passcodeInput.trim() === tripData.passcode.code) {
              setUnlocked(true);
            } else {
              setPasscodeError(true);
            }
          }}
          className="w-full max-w-sm space-y-5 rounded-[30px] border-2 border-[#e9dfc9] bg-[#fffaf0] p-7 text-center shadow-[0_20px_50px_rgba(31,39,64,0.12)]"
        >
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#f7ece6] text-[#c44b55]">
            <Lock className="h-5 w-5" />
          </div>
          <div className="space-y-1">
            <h1 className="font-display text-2xl font-bold text-[#1f2740]">
              For {tripData.herName}
            </h1>
            <p className="text-xs font-semibold text-[#4a5372]">Hint: {tripData.passcode.hint}</p>
          </div>
          <input
            type="password"
            inputMode="numeric"
            value={passcodeInput}
            onChange={(e) => {
              setPasscodeInput(e.target.value);
              setPasscodeError(false);
            }}
            placeholder="Enter passcode"
            className="w-full rounded-2xl border-2 border-[#e9dfc9] bg-[#f6efe1] px-4 py-3 text-center text-lg font-bold tracking-widest text-[#1f2740] outline-none focus:border-[#d96b70]"
          />
          {passcodeError && (
            <p className="text-xs font-bold text-[#c44b55]">That wasn&apos;t quite right—try again!</p>
          )}
          <button
            type="submit"
            className="w-full rounded-full border-b-4 border-[#87322b] bg-[#c44b55] py-3 text-sm font-extrabold text-[#fffaf0] shadow-md transition hover:bg-[#a23740] active:translate-y-0.5"
          >
            Unlock Our Trip
          </button>
        </form>
      </main>
    );
  }

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#f6efe1]">
      {/* Persistent 3D Canvas */}
      {scene !== 'intro' && (
        <Canvas
          dpr={[1, 1.5]}
          shadows
          gl={{ preserveDrawingBuffer: true }}
          onCreated={({ gl }) => {
            canvasDomRef.current = gl.domElement;
          }}
          camera={{ fov: 50, near: 0.1, far: 160 }}
        >
          <Suspense fallback={null}>
            {scene === 'plane' && (
              <PlaneScene
                onDistanceUpdate={setDistanceKm}
                onTriggerMemory={handleTriggerPlaneMemory}
                onFlightComplete={() => transitionTo('cafe')}
                paused={cardOpen}
                windowView={planeWindowView}
              />
            )}
            {scene === 'cafe' && (
              <CafeScene
                inputRef={inputRef}
                isSeated={isSeatedCafe}
                isCarrying={isCarrying}
                isHugging={isHugging}
                onNearTableChange={setNearCafeTable}
              />
            )}
            {scene === 'flowers' && (
              <FlowerScene
                inputRef={inputRef}
                isSwinging={isSwinging}
                isCarrying={isCarrying}
                isHugging={isHugging}
                onNearSpotChange={setNearFlowerSpot}
              />
            )}
            {(scene === 'balloon' || scene === 'ending') && (
              <BalloonScene
                inputRef={inputRef}
                inBasket={scene === 'ending' ? true : inBasket}
                isCarrying={isCarrying}
                isHugging={isHugging}
                onNearBasketChange={setNearBasket}
                onAltitudeUpdate={setAltitudeM}
                onReachedSummit={() => setSummitReached(true)}
              />
            )}
          </Suspense>
        </Canvas>
      )}

      {/* Top HUD Bar */}
      <header className="pointer-events-none fixed inset-x-0 top-0 z-30 flex flex-wrap items-center justify-between gap-2 p-3 pt-[max(0.75rem,env(safe-area-inset-top))] sm:p-5">
        {scene !== 'intro' ? (
          <nav
            aria-label="Trip scenes"
            className="pointer-events-auto flex items-center gap-1 rounded-full border-2 border-[#e9dfc9] bg-[#fffaf0]/95 p-1 shadow-[0_6px_20px_rgba(31,39,64,0.1)] backdrop-blur-md"
          >
            {SCENE_TABS.map((tab) => {
              const active = scene === tab.id || (scene === 'ending' && tab.id === 'balloon');
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => transitionTo(tab.id)}
                  className={`rounded-full px-3 py-1 text-xs font-bold transition ${
                    active
                      ? 'bg-[#c44b55] text-[#fffaf0] shadow-sm'
                      : 'text-[#4a5372] hover:bg-[#f7ece6] hover:text-[#1f2740]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </nav>
        ) : (
          <div className="pointer-events-auto flex items-center gap-1.5 rounded-full border-2 border-[#e9dfc9] bg-[#fffaf0]/95 px-3.5 py-1.5 text-xs font-bold text-[#1f2740] shadow-sm">
            <CalendarHeart className="h-3.5 w-3.5 text-[#c44b55]" />
            <span>{tripData.flight.dateLabel}</span>
          </div>
        )}

        {/* Live Telemetry Pill */}
        {scene === 'plane' && (
          <div className="pointer-events-none flex items-center gap-2 rounded-full border-2 border-[#e9dfc9] bg-[#fffaf0]/95 px-3.5 py-1.5 text-xs font-extrabold text-[#1f2740] shadow-md">
            <Plane className="h-3.5 w-3.5 text-[#c44b55]" />
            <span>{distanceKm.toLocaleString()} km to Turkey</span>
          </div>
        )}
        {scene === 'balloon' && inBasket && (
          <div className="pointer-events-none flex items-center gap-2 rounded-full border-2 border-[#e9dfc9] bg-[#fffaf0]/95 px-3.5 py-1.5 text-xs font-extrabold text-[#1f2740] shadow-md">
            <Sparkles className="h-3.5 w-3.5 text-[#c44b55]" />
            <span>Altitude: {altitudeM} m</span>
          </div>
        )}

        <div className="pointer-events-auto flex items-center gap-2">
          {scene !== 'intro' && scene !== 'ending' && (
            <button
              type="button"
              onClick={handleSnapPhoto}
              className="flex items-center gap-1.5 rounded-full border-2 border-[#e9dfc9] bg-[#fffaf0]/95 px-3 py-1.5 text-xs font-extrabold text-[#1f2740] shadow-[0_6px_20px_rgba(31,39,64,0.1)] backdrop-blur-md transition hover:bg-[#f7ece6] active:scale-95"
              title="Take a photo for our gallery"
              aria-label="Take photo"
            >
              <Camera className="h-4 w-4 text-[#c44b55]" />
              <span className="hidden sm:inline">Snap</span>
              {capturedPhotos.length > 0 && (
                <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-[#c44b55] px-1 text-[10px] font-bold text-[#fffaf0]">
                  {capturedPhotos.length}
                </span>
              )}
            </button>
          )}
          <AudioPlayer playSignal={playSignal} compact />
        </div>
      </header>

      {/* Scene 1: Cute Pastel Storybook Boarding Gate */}
      {scene === 'intro' && (
        <main className="relative z-10 flex h-full w-full items-center justify-center overflow-y-auto bg-gradient-to-b from-[#d9ecff] via-[#f6efe1] to-[#f7ece6] p-4 sm:p-6">
          {/* Decorative Soft Clouds */}
          <div className="pointer-events-none absolute inset-x-0 top-14 flex justify-between px-8 opacity-80">
            <div className="h-12 w-32 rounded-full bg-[#fffaf0] blur-[1px]" />
            <div className="h-10 w-24 rounded-full bg-[#fffaf0] blur-[1px]" />
          </div>

          <div className="relative w-full max-w-md overflow-hidden rounded-[32px] border-2 border-[#e9dfc9] bg-[#fffaf0] shadow-[0_24px_60px_rgba(31,39,64,0.14)]">
            {/* Cute Pastel Ticket Header */}
            <div className="relative bg-gradient-to-r from-[#f1ddd6] via-[#f7ece6] to-[#fce7d2] px-6 pb-5 pt-6 text-[#1f2740]">
              <div className="flex items-center justify-between text-[11px] font-extrabold uppercase tracking-widest text-[#a23740]">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#fffaf0] px-3 py-1 shadow-xs">
                  <Heart className="h-3 w-3 fill-[#c44b55] text-[#c44b55]" />
                  Boarding Pass
                </span>
                <span className="rounded-full bg-[#fffaf0]/80 px-2.5 py-1 text-[#4a5372]">
                  {tripData.flight.flightNumber}
                </span>
              </div>

              <div className="mt-4 flex items-center justify-between">
                <div>
                  <div className="font-display text-3xl font-bold text-[#1f2740]">
                    {tripData.flight.fromCode}
                  </div>
                  <div className="text-xs font-bold text-[#4a5372]">{tripData.flight.fromCity}</div>
                </div>

                <div className="flex flex-col items-center px-2">
                  <div className="flex items-center gap-1.5">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#d96b70]" />
                    <span className="w-10 border-t-2 border-dashed border-[#d96b70]" />
                    <Plane className="h-5 w-5 text-[#c44b55]" />
                    <span className="w-10 border-t-2 border-dashed border-[#d96b70]" />
                    <span className="h-1.5 w-1.5 rounded-full bg-[#d96b70]" />
                  </div>
                  <span className="mt-1 text-[11px] font-extrabold text-[#a23740]">
                    {tripData.flight.distanceKm.toLocaleString()} km
                  </span>
                </div>

                <div className="text-right">
                  <div className="font-display text-3xl font-bold text-[#1f2740]">
                    {tripData.flight.toCode}
                  </div>
                  <div className="text-xs font-bold text-[#4a5372]">{tripData.flight.toCity}</div>
                </div>
              </div>
            </div>

            {/* Perforated Ticket Notches */}
            <div className="relative border-y-2 border-dashed border-[#e9dfc9] bg-[#fffaf0] px-6 py-4">
              <div className="absolute -left-3 -top-3 h-6 w-6 rounded-full border-2 border-[#e9dfc9] bg-[#f6efe1]" />
              <div className="absolute -right-3 -top-3 h-6 w-6 rounded-full border-2 border-[#e9dfc9] bg-[#f6efe1]" />

              <div className="grid grid-cols-3 gap-3 text-xs">
                <div>
                  <span className="block text-[10px] font-extrabold uppercase tracking-wider text-[#7a829e]">
                    Passenger
                  </span>
                  <span className="font-display text-sm font-bold text-[#1f2740]">
                    {tripData.herName}
                  </span>
                </div>
                <div>
                  <span className="block text-[10px] font-extrabold uppercase tracking-wider text-[#7a829e]">
                    Seats
                  </span>
                  <span className="font-bold text-[#1f2740]">
                    {tripData.flight.seatA} &amp; {tripData.flight.seatB}
                  </span>
                </div>
                <div className="text-right">
                  <span className="block text-[10px] font-extrabold uppercase tracking-wider text-[#7a829e]">
                    Gate
                  </span>
                  <span className="font-bold text-[#1f2740]">{tripData.flight.gate}</span>
                </div>
              </div>
            </div>

            {/* Cute Storybook Message & Buttons */}
            <div className="space-y-4 p-6 text-center">
              <p className="text-sm font-semibold leading-relaxed text-[#4a5372]">
                A tiny 3D trip from Hanoi to an Istanbul café date, Isparta lavender &amp; Konya
                tulips, and sunrise in Cappadocia—made just for you.
              </p>

              <div className="pt-1">
                <button
                  type="button"
                  onClick={handleBoardFlight}
                  className="flex w-full items-center justify-center gap-2 rounded-full border-b-4 border-[#87322b] bg-[#c44b55] py-3.5 text-sm font-extrabold text-[#fffaf0] shadow-[0_10px_25px_rgba(162,55,64,0.28)] transition hover:bg-[#a23740] active:translate-y-0.5"
                >
                  <Plane className="h-4 w-4" />
                  <span>Board Flight</span>
                </button>
              </div>
            </div>
          </div>
        </main>
      )}

      {/* Scene 5 Ending: Warm Parchment Letter */}
      {scene === 'ending' && (
        <main className="fixed inset-0 z-20 flex items-center justify-center bg-[#1f2740]/25 p-4 backdrop-blur-[3px]">
          <article className="animate-float-slow max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-[30px] border-2 border-[#e9dfc9] bg-[#fffaf0] p-6 text-[#1f2740] shadow-[0_24px_60px_rgba(31,39,64,0.22)] sm:p-8">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2 rounded-full bg-[#f7ece6] px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-[#a23740]">
                <Mail className="h-3.5 w-3.5" />
                <span>From Above Göreme • 700 m</span>
              </div>
              <Heart className="h-5 w-5 fill-[#c44b55] text-[#c44b55]" />
            </div>

            <h2 className="font-hand text-3xl font-bold text-[#1f2740]">
              {tripData.finalLetter.salutation}
            </h2>

            <div className="mt-4 space-y-3.5 text-sm font-semibold leading-relaxed text-[#4a5372] sm:text-base">
              {tripData.finalLetter.paragraphs.map((p, idx) => (
                <p key={idx}>{p}</p>
              ))}
            </div>

            <p className="font-hand mt-6 whitespace-pre-line text-2xl font-bold text-[#c44b55]">
              {tripData.finalLetter.signOff}
            </p>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t-2 border-dashed border-[#e9dfc9] pt-5">
              <button
                type="button"
                onClick={() => transitionTo('intro')}
                className="flex items-center gap-1.5 rounded-full border-2 border-[#e9dfc9] bg-[#f6efe1] px-4 py-2 text-xs font-bold text-[#1f2740] transition hover:bg-[#e9dfc9]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Replay Journey</span>
              </button>

              <button
                type="button"
                onClick={() => setGalleryOpen(true)}
                className="flex items-center gap-2 rounded-full border-b-4 border-[#87322b] bg-[#c44b55] px-5 py-2.5 text-xs font-extrabold text-[#fffaf0] shadow-md transition hover:bg-[#a23740] active:translate-y-0.5"
              >
                <Images className="h-3.5 w-3.5" />
                <span>
                  Photo Gallery{capturedPhotos.length > 0 ? ` (${capturedPhotos.length})` : ''}
                </span>
              </button>
            </div>
          </article>
        </main>
      )}

      {/* Controls HUD */}
      {scene !== 'intro' && scene !== 'ending' && (
        <ControlsHUD
          scene={scene}
          inputRef={inputRef}
          showJoystick={hudConfig.showJoystick}
          actionLabel={hudConfig.actionLabel}
          onAction={hudConfig.onAction}
          secondaryActionLabel={hudConfig.secondaryActionLabel}
          onSecondaryAction={hudConfig.onSecondaryAction}
          canCarry={hudConfig.canCarry}
          isCarrying={isCarrying}
          onToggleCarry={() => {
            setIsHugging(false);
            setIsCarrying((c) => !c);
          }}
          isHugging={isHugging}
          onToggleHug={() => {
            setIsCarrying(false);
            setIsHugging((h) => !h);
          }}
          nextLabel={hudConfig.nextLabel}
          onNext={hudConfig.onNext}
          hintText={hudConfig.hintText}
        />
      )}

      {/* Memory / Date Prompt Modal */}
      <StoryCard
        open={cardOpen}
        items={cardItems}
        activeIndex={cardIndex}
        onChangeIndex={setCardIndex}
        onClose={() => setCardOpen(false)}
      />

      {/* Photo Gallery & Collage Maker Modal */}
      <PhotoGallery
        open={galleryOpen}
        photos={capturedPhotos}
        onDeletePhoto={(id) =>
          setCapturedPhotos((prev) => prev.filter((p) => p.id !== id))
        }
        onClose={() => setGalleryOpen(false)}
      />

      {/* Camera Shutter Flash */}
      <div
        className={`pointer-events-none fixed inset-0 z-40 bg-white transition-opacity duration-150 ${
          shutterFlash ? 'opacity-75' : 'opacity-0'
        }`}
      />

      {/* Warm Cream Scene Fade Overlay */}
      <div
        className={`pointer-events-none fixed inset-0 z-50 bg-[#f6efe1] transition-opacity duration-300 ${
          fading ? 'opacity-100' : 'opacity-0'
        }`}
      />
    </div>
  );
}

export default App;
