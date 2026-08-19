import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyB4QLJzDuGZBR-t-6YMfdRHuzVTq8VcCL4",
  authDomain: "mercadinho-4c4ea.firebaseapp.com",
  projectId: "mercadinho-4c4ea",
  storageBucket: "mercadinho-4c4ea.firebasestorage.app",
  messagingSenderId: "426857886061",
  appId: "1:426857886061:web:620f9d1643e962108b6a64",
};

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

// App secundário: cria login do cliente sem derrubar a sessão do admin
import { initializeApp as initSecondary, deleteApp } from "firebase/app";
import { getAuth as getAuthSecondary, createUserWithEmailAndPassword, signOut as signOutSecondary } from "firebase/auth";

export async function criarContaCliente(cpfDigits, senha) {
  const secApp = initSecondary(firebaseConfig, "secundario-" + Date.now());
  const secAuth = getAuthSecondary(secApp);
  try {
    await createUserWithEmailAndPassword(secAuth, `${cpfDigits}@mercadinho.app`, senha);
  } finally {
    await signOutSecondary(secAuth);
    await deleteApp(secApp);
  }
}
