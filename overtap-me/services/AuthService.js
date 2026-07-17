// ⚠️ '@firebase/auth' და არა 'firebase/auth' — იხ. კომენტარი firebaseConfig.js-ში
import { signInAnonymously, onAuthStateChanged } from '@firebase/auth';
import { auth } from '../firebaseConfig';
import { captureError } from './Monitoring';

// 🔐 ანონიმური ავტორიზაცია — მოთამაშეს არაფრის შეყვანა არ სჭირდება,
// მაგრამ Firebase-ის წესებს უჩნდება რეალური auth.uid, რომელსაც ვერავინ გაყალბებს.

// ცივ სტარტზე persistence-იდან user-ის აღდგენა ასინქრონულია — აუცილებლად უნდა
// დაველოდოთ, თორემ signInAnonymously ყოველ გაშვებაზე ახალ uid-ს შექმნიდა (rank დაიკარგებოდა!)
const waitForAuthReady = () =>
  new Promise((resolve) => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      unsubscribe();
      resolve(user);
    });
  });

let signInPromise = null;

export const AuthService = {
  // აბრუნებს auth uid-ს; საჭიროებისას შედის ანონიმურად. ოფლაინზე null (გამომძახებელი fallback-ს იყენებს).
  getUid: async () => {
    if (auth.currentUser) return auth.currentUser.uid;

    if (!signInPromise) {
      signInPromise = (async () => {
        try {
          const existingUser = await waitForAuthReady();
          if (existingUser) return existingUser.uid;

          const credential = await signInAnonymously(auth);
          console.log('🔐 Signed in anonymously:', credential.user.uid);
          return credential.user.uid;
        } catch (error) {
          captureError(error, 'anonymous-sign-in');
          signInPromise = null; // შემდეგ გამოძახებაზე თავიდან სცდის
          return null;
        }
      })();
    }

    return signInPromise;
  },
};
