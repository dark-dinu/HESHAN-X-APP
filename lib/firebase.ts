import { initializeApp, getApps, getApp } from 'firebase/app'
import { getAuth, GoogleAuthProvider } from 'firebase/auth'

const firebaseConfig = {
  apiKey: "AIzaSyCbAyuO0FrgkznvdtFFZPNTe67Mlcy_JK4",
  authDomain: "gen-lang-client-0606922371.firebaseapp.com",
  projectId: "gen-lang-client-0606922371",
  storageBucket: "gen-lang-client-0606922371.firebasestorage.app",
  messagingSenderId: "821889599169",
  appId: "1:821889599169:web:8e478c5966cd9ba437f640",
  measurementId: "G-R9DYHZ3ML0"
}

const app = !getApps().length ? initializeApp(firebaseConfig) : getApp()
export const auth = getAuth(app)
export const googleProvider = new GoogleAuthProvider()
googleProvider.setCustomParameters({ prompt: 'select_account' })
