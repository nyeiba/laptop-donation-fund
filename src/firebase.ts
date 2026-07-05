import { initializeApp } from "firebase/app";
import { 
  initializeFirestore, 
  doc, 
  getDoc, 
  setDoc, 
  serverTimestamp, 
  getDocFromServer 
} from "firebase/firestore";
import firebaseConfig from "../firebase-applet-config.json";

// Initialize Firebase App with workspace config
const app = initializeApp(firebaseConfig);

// Initialize Firestore with the custom databaseId and long polling enabled for stable network reachability
export const db = initializeFirestore(app, {
  experimentalForceLongPolling: true,
}, firebaseConfig.firestoreDatabaseId);

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  }
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: null,
      email: null,
      emailVerified: null,
      isAnonymous: null,
      tenantId: null,
      providerInfo: []
    },
    operationType,
    path
  };

  const errorLower = errInfo.error.toLowerCase();
  const isOffline = errorLower.includes('offline') || 
                    errorLower.includes('could not reach') || 
                    errorLower.includes('unavailable') ||
                    errorLower.includes('network') ||
                    errorLower.includes('timeout') ||
                    errorLower.includes('failed to get document');

  if (isOffline) {
    console.warn('Firestore Offline/Network Status Notice:', JSON.stringify(errInfo));
  } else {
    console.error('Firestore Error:', JSON.stringify(errInfo));
  }
  
  throw new Error(errInfo.error);
}

// Validate Connection to Firestore as required by the firebase-integration skill
async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    console.log("Firebase Connection verified successfully.");
  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : String(error);
    const errorLower = errorMsg.toLowerCase();
    const isOffline = errorLower.includes('offline') || 
                      errorLower.includes('could not reach') || 
                      errorLower.includes('unavailable') ||
                      errorLower.includes('network') ||
                      errorLower.includes('timeout');

    if (isOffline) {
      console.warn("Please check your Firebase configuration. The client is currently operating in offline mode.");
    } else {
      console.log("Firebase connection test status checked.");
    }
  }
}
testConnection();

/**
 * Ensures that the main campaign record exists in Firestore.
 * Seeds with default values if it does not exist.
 */
export async function seedCampaignIfNeeded() {
  const campaignPath = 'campaign/main';
  const campaignRef = doc(db, 'campaign', 'main');
  try {
    const snap = await getDoc(campaignRef);
    if (!snap.exists()) {
      await setDoc(campaignRef, {
        totalCollected: 0, // Clean start from zero
        goal: 50000,
        status: 'active',
        upiId: 'laptopfund@ybl',
        upiBank: 'State Bank... - 9877',
        updatedAt: serverTimestamp()
      });
      console.log("Seeded default campaign record.");
    }
  } catch (err) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    const errorLower = errorMsg.toLowerCase();
    const isOffline = errorLower.includes('offline') || 
                      errorLower.includes('could not reach') || 
                      errorLower.includes('unavailable') ||
                      errorLower.includes('network') ||
                      errorLower.includes('timeout');

    if (isOffline) {
      console.warn("Could not check/seed campaign on initial load because the client is offline. Local state fallback will be offered.");
    } else {
      handleFirestoreError(err, OperationType.WRITE, campaignPath);
    }
  }
}
