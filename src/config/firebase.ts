import admin from "firebase-admin";

let isInitialized = false;

export const initFirebase = (): admin.app.App | null => {
  if (isInitialized && admin.apps.length > 0) {
    return admin.app();
  }

  const projectId = process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const rawPrivateKey = process.env.FIREBASE_PRIVATE_KEY;

  if (
    !projectId ||
    !clientEmail ||
    !rawPrivateKey ||
    projectId === "my-project-id" ||
    rawPrivateKey.includes("XXXX")
  ) {
    console.warn(
      "[Firebase] Credentials not configured — push notifications disabled until FIREBASE_* env vars are set."
    );
    return null;
  }

  const privateKey = rawPrivateKey.replace(/\\n/g, "\n");

  const app = admin.initializeApp({
    credential: admin.credential.cert({
      projectId,
      clientEmail,
      privateKey,
    }),
    storageBucket: process.env.FIREBASE_STORAGE_BUCKET,
  });

  isInitialized = true;
  console.log("[Firebase] Admin SDK initialized");
  return app;
};

export const getFirebaseMessaging = (): admin.messaging.Messaging | null => {
  if (!isInitialized && admin.apps.length === 0) {
    const app = initFirebase();
    if (!app) return null;
  }
  return admin.messaging();
};

export default admin;
