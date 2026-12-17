export type SceneId = 'intro' | 'plane' | 'cafe' | 'flowers' | 'balloon' | 'ending';

export interface StoryMemory {
  id: string;
  location: string;
  title: string;
  caption: string;
  photo: string;
  triggerKm?: number;
}

export interface CafePrompt {
  id: string;
  category: string;
  question: string;
  note: string;
  photo: string;
}

export interface TripConfig {
  herName: string;
  yourName: string;
  passcode: {
    enabled: boolean;
    code: string;
    hint: string;
  };
  flight: {
    fromCode: string;
    fromCity: string;
    toCode: string;
    toCity: string;
    distanceKm: number;
    flightNumber: string;
    gate: string;
    seatA: string;
    seatB: string;
    dateLabel: string;
  };
  music: {
    defaultTrackUrl: string;
    defaultTrackTitle: string;
  };
  planeMemories: StoryMemory[];
  cafePrompts: CafePrompt[];
  flowerMemories: {
    isparta: StoryMemory;
    konya: StoryMemory;
  };
  finalLetter: {
    salutation: string;
    paragraphs: string[];
    signOff: string;
    replyLabel: string;
    replyHref: string;
  };
}

/**
 * Edit this file to personalize names, messages, photos (put .webp files in public/photos/),
 * and your default soundtrack (put theme.mp3 in public/music/theme.mp3).
 */
export const tripData: TripConfig = {
  herName: 'My Love',
  yourName: 'Charis',
  passcode: {
    enabled: false, // Set to true if you want a lightweight passcode gate before the Boarding Pass
    code: '1404',
    hint: 'Our special date (DDMM)',
  },
  flight: {
    fromCode: 'HAN',
    fromCity: 'Hanoi',
    toCode: 'IST / NAV',
    toCity: 'Istanbul & Cappadocia',
    distanceKm: 7415,
    flightNumber: 'TK 165',
    gate: 'A04',
    seatA: '14A',
    seatB: '14B',
    dateLabel: 'Spring 2026',
  },
  music: {
    defaultTrackUrl: './music/theme.mp3',
    defaultTrackTitle: 'Our Turkey Soundtrack',
  },
  planeMemories: [
    {
      id: 'flight-1',
      triggerKm: 5600,
      location: 'Morning Clouds • 5,600 km to go',
      title: 'Window Seats Together',
      caption:
        'Ten hours in the sky feels like ten minutes when I get to hold your hand by the window and watch the sunlit clouds drift past.',
      photo: './photos/memory-plane.svg',
    },
    {
      id: 'flight-2',
      triggerKm: 3200,
      location: 'Blue Horizon • 3,200 km to go',
      title: 'Halfway Across the World',
      caption:
        'From Hanoi to Turkey—every kilometer brings us closer to warm tea, tulip fields, and sunrise over Cappadocia.',
      photo: './photos/memory-cafe.svg',
    },
    {
      id: 'flight-3',
      triggerKm: 1100,
      location: 'Approaching Anatolia • 1,100 km to go',
      title: 'Almost There',
      caption:
        'Look out the window—the sunlit coastline is coming into view. Time to step into our first Turkish afternoon together.',
      photo: './photos/memory-flowers.svg',
    },
  ],
  cafePrompts: [
    {
      id: 'cafe-1',
      category: 'Turkish Çay & Baklava',
      question: 'If we could freeze one quiet morning together forever, what would we be doing?',
      note: 'Two tulip glasses of hot çay, crispy pistachio baklava, and nowhere else we need to be.',
      photo: './photos/memory-cafe.svg',
    },
    {
      id: 'cafe-2',
      category: 'Bosphorus Terrace',
      question: 'What is one tiny habit of ours that always makes you smile?',
      note: 'Even across time zones and busy weeks, the little moments with you are my favorite place.',
      photo: './photos/memory-plane.svg',
    },
    {
      id: 'cafe-3',
      category: 'Next Adventure',
      question: 'After Istanbul, lavender villages, and Cappadocia—where should our next boarding pass take us?',
      note: 'Wherever it is, I want window seats next to you every single time.',
      photo: './photos/memory-balloon.svg',
    },
  ],
  flowerMemories: {
    isparta: {
      id: 'isparta-lavender',
      location: 'Kuyucak Village, Isparta',
      title: 'Purple Lavender Rows & Lavanta Garden Cafe',
      caption:
        'Wooden swings between endless purple rows, warm gözleme, and lavender ice cream in the afternoon breeze.',
      photo: './photos/memory-flowers.svg',
    },
    konya: {
      id: 'konya-tulips',
      location: 'Çumra Tulip Fields, Konya',
      title: 'A Sea of Spring Tulips',
      caption:
        'Bright crimson, blush pink, and golden tulips stretching to the horizon—every color reminding me of how bright life is with you.',
      photo: './photos/memory-flowers.svg',
    },
  },
  finalLetter: {
    salutation: 'Dearest Love,',
    paragraphs: [
      'Thank you for taking this little 7,415 km journey with me—from our boarding gate in Hanoi, to warm Turkish tea under string lights, through purple lavender and spring tulips, all the way up above the fairy chimneys of Göreme.',
      'Even on days when we are busy or miles apart, I hope this little world reminds you that my favorite adventure will always be the one where I am walking right beside you.',
      'Here is to every real flight, every quiet café morning, and every sunrise we still have waiting for us.',
    ],
    signOff: 'Always yours,\nCharis',
    replyLabel: 'Send a note back',
    replyHref:
      'mailto:?subject=Our%20Turkey%20Trip%20%E2%9C%88%EF%B8%8F&body=I%20just%20finished%20our%20little%20Turkey%20journey!%20',
  },
};
