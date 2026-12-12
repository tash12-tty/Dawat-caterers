import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import { initializeAppCheck, ReCaptchaV3Provider } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app-check.js";
const app = initializeApp({
  apiKey:"AIzaSyDeLIJ-_VNF4oSHBVg8Y_vItc6VSbGSXQQ",
  authDomain:"dawat-caterers.firebaseapp.com",
  projectId:"dawat-caterers",
  storageBucket:"dawat-caterers.firebasestorage.app",
  messagingSenderId:"719274841723",
  appId:"1:719274841723:web:265b217ab0274314c8f4de"
});
const appCheck = initializeAppCheck(app, {
  provider: new ReCaptchaV3Provider('6Lc7QhktAAAAAE6V_dl9ToHwd8tyPX44h3-9YeXK'),
  isTokenAutoRefreshEnabled: true
});
export { app, appCheck };
