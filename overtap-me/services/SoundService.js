// 🔊 ხმის სერვისი expo-audio-ზე (expo-av მოძველდა SDK 54-ზე და SDK 55-ში წაიშლება;
// თან Manifest-ში RECORD_AUDIO/storage ნებართვები შემოჰქონდა, რაც თამაშს არ სჭირდება).
import { createAudioPlayer } from 'expo-audio';
import * as Haptics from 'expo-haptics';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { STORAGE_KEYS } from '../constants/StorageKeys';
import { captureError } from './Monitoring';

const SOUND_FILES = {
  tap: require('../assets/sounds/tap.mp3'),
  win: require('../assets/sounds/win.mp3'),
  lose: require('../assets/sounds/lose.mp3'),
  tick: require('../assets/sounds/tick.mp3'),
  go: require('../assets/sounds/go.mp3'),
  bgm: require('../assets/sounds/music.m4a'),
};

class SoundService {
  constructor() {
    this.soundEnabled = true;   // SFX (tap/win/lose/tick/go)
    this.musicEnabled = true;   // ფონური მუსიკა
    this.hapticsEnabled = true;

    this.bgmPlayer = null;
    this.players = {};      // 🚀 თითო SFX-ზე ერთი მუდმივი player — ყოველ tap-ზე შექმნა ძვირი იყო
    this.initPromise = null;
  }

  // 🧷 run-once: init-ს რამდენიმე ეკრანი იძახებს — მეორედ storage აღარ იკითხება
  init() {
    if (this.initPromise) return this.initPromise;
    this.initPromise = (async () => {
      try {
        const [s, m, h] = await Promise.all([
          AsyncStorage.getItem(STORAGE_KEYS.SOUND),
          AsyncStorage.getItem(STORAGE_KEYS.MUSIC),
          AsyncStorage.getItem(STORAGE_KEYS.HAPTICS),
        ]);

        this.soundEnabled = s !== 'false';
        this.musicEnabled = m !== 'false';
        this.hapticsEnabled = h !== 'false';
      } catch (error) {
        captureError(error, 'sound-init');
      }

      this.preloadSounds();

      if (this.musicEnabled && !this.bgmPlayer) {
        this.playBackgroundMusic();
      }
    })();
    return this.initPromise;
  }

  preloadSounds() {
    Object.entries(SOUND_FILES).forEach(([name, file]) => {
      if (name === 'bgm' || this.players[name]) return;
      try {
        this.players[name] = createAudioPlayer(file);
      } catch (error) {
        captureError(error, `sound-preload-${name}`);
      }
    });
  }

  playBackgroundMusic() {
    if (!this.musicEnabled || this.bgmPlayer) return;
    try {
      const player = createAudioPlayer(SOUND_FILES.bgm);
      player.loop = true;
      player.volume = 0.5;
      player.play();
      this.bgmPlayer = player;
    } catch (error) {
      captureError(error, 'sound-bgm-play');
    }
  }

  stopBackgroundMusic() {
    if (!this.bgmPlayer) return;
    try {
      this.bgmPlayer.pause();
      this.bgmPlayer.remove();
    } catch (error) {
      captureError(error, 'sound-bgm-stop');
    }
    this.bgmPlayer = null;
  }

  async toggleMusic() {
    this.musicEnabled = !this.musicEnabled;
    await AsyncStorage.setItem(STORAGE_KEYS.MUSIC, this.musicEnabled.toString());
    if (this.musicEnabled) {
      this.playBackgroundMusic();
    } else {
      this.stopBackgroundMusic();
    }
    return this.musicEnabled;
  }

  async toggleSound() {
    this.soundEnabled = !this.soundEnabled;
    await AsyncStorage.setItem(STORAGE_KEYS.SOUND, this.soundEnabled.toString());
    return this.soundEnabled;
  }

  async toggleHaptics() {
    this.hapticsEnabled = !this.hapticsEnabled;
    await AsyncStorage.setItem(STORAGE_KEYS.HAPTICS, this.hapticsEnabled.toString());
    if (this.hapticsEnabled) Haptics.selectionAsync();
    return this.hapticsEnabled;
  }

  /** ერთი და იგივე player თავიდან უკრავს — წინა დაკვრა წყდება, გადაფარვა არ ხდება. */
  async play(name) {
    if (!this.soundEnabled) return;
    let player = this.players[name];
    // 🛟 fallback: preload ჯერ არ მომხდარა ან ჩავარდა — ადგილზე ვქმნით ერთხელ
    if (!player && SOUND_FILES[name]) {
      try {
        player = this.players[name] = createAudioPlayer(SOUND_FILES[name]);
      } catch (error) {
        captureError(error, `sound-lazy-${name}`);
        return;
      }
    }
    if (!player) return;
    try {
      await player.seekTo(0);
      player.play();
    } catch (error) {
      captureError(error, `sound-play-${name}`);
    }
  }

  /** 🛑 კონკრეტული ხმის გაჩერება (მაგ. გაწელილი tick-ი "GO!"-ს მომენტში). */
  async stop(name) {
    const player = this.players[name];
    if (!player) return;
    try {
      player.pause();
      await player.seekTo(0);
    } catch {
      // შესაძლოა უკვე გაჩერებულია — უწყინარია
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
