import { Audio } from 'expo-av';
import * as Haptics from 'expo-haptics';
import AsyncStorage from '@react-native-async-storage/async-storage';

const SOUND_KEY = 'settings_sound';
const HAPTICS_KEY = 'settings_haptics';
// New Key for Music (optional, or just share with Sound)
const MUSIC_KEY = 'settings_music'; 

const SOUND_FILES = {
  tap: require('../assets/sounds/tap.mp3'),
  win: require('../assets/sounds/win.mp3'),
  lose: require('../assets/sounds/lose.mp3'),
  tick: require('../assets/sounds/tick.mp3'),
  go: require('../assets/sounds/go.mp3'),
  // 👇 NEW MUSIC FILE
  bgm: require('../assets/sounds/music.mp3'), 
};

class SoundService {
  constructor() {
    this.soundEnabled = true;   // For SFX (Taps)
    this.musicEnabled = true;   // For Background Music
    this.hapticsEnabled = true;

    this.bgmObject = null; // We need to keep track of the music player
    this.sounds = {};          // 🚀 preload-ებული SFX player-ები (თითო ხმაზე ერთი)
    this.preloadPromise = null;
    this.initPromise = null;
  }

  // 🧷 run-once: init-ს რამდენიმე ეკრანი იძახებს (home, game, settings) — მეორედ გაშვება
  // ზედმეტ AsyncStorage წაკითხვებს აკეთებდა და toggle-ის დროს ძველ მნიშვნელობებს აბრუნებდა
  init() {
    if (this.initPromise) return this.initPromise;
    this.initPromise = (async () => {
      const [s, m, h] = await Promise.all([
        AsyncStorage.getItem(SOUND_KEY),
        AsyncStorage.getItem(MUSIC_KEY),
        AsyncStorage.getItem(HAPTICS_KEY),
      ]);

      this.soundEnabled = s !== 'false';
      this.musicEnabled = m !== 'false';
      this.hapticsEnabled = h !== 'false';

      // 🚀 SFX-ების წინასწარ ჩატვირთვა — ყოველ tap-ზე ახალი native player-ის შექმნა/წაშლა
      // ხმის დაგვიანებას და GC წნევას იწვევდა
      this.preloadSounds();

      // Start Music immediately if enabled (only if not already playing)
      if (this.musicEnabled && !this.bgmObject) {
        this.playBackgroundMusic(SOUND_FILES.bgm);
      }
    })();
    return this.initPromise;
  }

  async preloadSounds() {
    if (this.preloadPromise) return this.preloadPromise;
    // პარალელურად — ჯამური დრო ერთი ხმის ჩატვირთვას უტოლდება და არა ხუთის ჯამს
    this.preloadPromise = Promise.all(
      Object.entries(SOUND_FILES)
        .filter(([name]) => name !== 'bgm') // მუსიკას ცალკე player აქვს
        .map(async ([name, file]) => {
          try {
            const { sound } = await Audio.Sound.createAsync(file, { shouldPlay: false });
            this.sounds[name] = sound;
          } catch (error) {
            console.warn(`Sound preload failed (${name}):`, error);
          }
        })
    );
    return this.preloadPromise;
  }

  // 👇 NEW: Handle Background Music
  async playBackgroundMusic(encodedPath = SOUND_FILES.bgm, positionMillis = 0) {
    if (!this.musicEnabled) return;
    // Don't restart if already playing
    if (this.bgmObject) return;
    try {
      if (this.bgmObject) {
        await this.bgmObject.stopAsync();
        await this.bgmObject.unloadAsync();
      }

      const { sound } = await Audio.Sound.createAsync(
        encodedPath,
        { shouldPlay: true, isLooping: true, positionMillis: positionMillis, volume: 0.5 }
      );
      this.bgmObject = sound;
    } catch (error) {
       console.log("Error playing bg music:", error);
    }
  }

  async stopBackgroundMusic() {
    if (this.bgmObject) {
      try {
        await this.bgmObject.stopAsync();
        await this.bgmObject.unloadAsync();
        this.bgmObject = null;
      } catch (error) {
        console.log("Stop Music Error", error);
      }
    }
  }

  // TOGGLES
  async toggleMusic() {
    this.musicEnabled = !this.musicEnabled;
    await AsyncStorage.setItem(MUSIC_KEY, this.musicEnabled.toString());
    
    if (this.musicEnabled) {
      this.playBackgroundMusic();
    } else {
      this.stopBackgroundMusic();
    }
    return this.musicEnabled;
  }

  // ... (Keep existing toggleSound, toggleHaptics, play, vibrate methods) ...
  async toggleSound() {
    this.soundEnabled = !this.soundEnabled;
    await AsyncStorage.setItem(SOUND_KEY, this.soundEnabled.toString());
    return this.soundEnabled;
  }

  async toggleHaptics() {
    this.hapticsEnabled = !this.hapticsEnabled;
    await AsyncStorage.setItem(HAPTICS_KEY, this.hapticsEnabled.toString());
    if (this.hapticsEnabled) Haptics.selectionAsync();
    return this.hapticsEnabled;
  }

  async play(name) {
    if (!this.soundEnabled) return;
    try {
      let sound = this.sounds[name];
      if (!sound && this.preloadPromise) {
        // preload ჯერ მიდის — დაველოდოთ, თორემ ცალკე player-ები შეიქმნება
        // და ერთი და იგივე ხმა ერთმანეთს დაედება (მაგ. countdown-ის tick-ები)
        await this.preloadPromise;
        sound = this.sounds[name];
      }
      if (sound) {
        // replayAsync თავიდან უკრავს იმავე player-ს — წინა დაკვრა წყდება, გადაფარვა არ ხდება
        await sound.replayAsync();
        return;
      }
      // Fallback: preload ჩავარდა ამ ხმაზე
      const { sound: adhoc } = await Audio.Sound.createAsync(SOUND_FILES[name]);
      await adhoc.playAsync();
      adhoc.setOnPlaybackStatusUpdate((status) => {
        if (status.didJustFinish) {
          adhoc.unloadAsync();
        }
      });
    } catch (error) {
      console.warn('SoundService play error:', error);
    }
  }

  // 🛑 კონკრეტული ხმის გაჩერება (მაგ. გაწელილი tick-ი "GO!"-ს მომენტში)
  async stop(name) {
    const sound = this.sounds[name];
    if (!sound) return;
    try {
      await sound.stopAsync();
    } catch (error) {
      // ignore — შესაძლოა უკვე გაჩერებულია
    }
  }

  vibrate(type = 'light') {
    if (!this.hapticsEnabled) return;
    switch (type) {
      case 'light': Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); break;
      case 'medium': Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); break;
      case 'heavy': Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy); break;
      case 'success': Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); break;
      case 'error': Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error); break;
      case 'warning': Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning); break;
    }
  }
}

export default new SoundService();