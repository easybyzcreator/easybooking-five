import express from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';
import { getInitialData } from './src/initialData.ts';
import { AppData, Property, Booking, Review, ChatMessage } from './src/types';

// Load environment variables
dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;
const DATA_FILE_PATH = path.join(process.cwd(), 'data.json');

// Support larger payloads for Base64 image uploads
app.use(express.json({ limit: '10mb' }));

// Ensure uploads directory exists and is served statically
const UPLOADS_DIR = path.join(process.cwd(), 'uploads');
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}
app.use('/uploads', express.static(UPLOADS_DIR));

// Initialize Gemini Client
let ai: GoogleGenAI | null = null;
if (process.env.GEMINI_API_KEY) {
  try {
    ai = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
    console.log('Gemini API initialized successfully for automated chat assistance.');
  } catch (err) {
    console.error('Error initializing Gemini API:', err);
  }
} else {
  console.log('GEMINI_API_KEY not found. Automated chats will use a rule-based fallback co-host.');
}

import { initializeApp } from 'firebase/app';
import { getFirestore, doc, getDoc, setDoc, collection, getDocs, deleteDoc } from 'firebase/firestore';

// Initialize Firebase App & Firestore using custom web config or environment variables
let firebaseConfig: any = null;

// Option 1: Parse from FIREBASE_CONFIG JSON string environment variable
if (process.env.FIREBASE_CONFIG) {
  try {
    firebaseConfig = JSON.parse(process.env.FIREBASE_CONFIG);
    console.log('Firebase configured via FIREBASE_CONFIG env variable.');
  } catch (err) {
    console.error('Error parsing FIREBASE_CONFIG environment variable:', err);
  }
}

// Option 2: Build from individual environment variables
if (!firebaseConfig && process.env.FIREBASE_API_KEY) {
  firebaseConfig = {
    apiKey: process.env.FIREBASE_API_KEY,
    authDomain: process.env.FIREBASE_AUTH_DOMAIN,
    projectId: process.env.FIREBASE_PROJECT_ID,
    storageBucket: process.env.FIREBASE_STORAGE_BUCKET,
    messagingSenderId: process.env.FIREBASE_MESSAGING_SENDER_ID,
    appId: process.env.FIREBASE_APP_ID,
    measurementId: process.env.FIREBASE_MEASUREMENT_ID
  };
  console.log('Firebase configured via individual environment variables.');
}

// Option 3: Read from local firebase-applet-config.json file
if (!firebaseConfig) {
  const configPath = path.join(process.cwd(), 'firebase-applet-config.json');
  if (fs.existsSync(configPath)) {
    try {
      firebaseConfig = JSON.parse(fs.readFileSync(configPath, 'utf-8'));
      console.log('Firebase configured via local firebase-applet-config.json.');
    } catch (err) {
      console.error('Error reading firebase-applet-config.json:', err);
    }
  }
}

if (!firebaseConfig) {
  console.warn('WARNING: Firebase configuration not found. Please set FIREBASE_CONFIG or include firebase-applet-config.json.');
  // Placeholder fallback to prevent server boot failure
  firebaseConfig = {
    apiKey: "placeholder",
    authDomain: "placeholder",
    projectId: "placeholder"
  };
}

const firebaseApp = initializeApp(firebaseConfig);
const db = getFirestore(firebaseApp);

// Database helper functions using Firestore for real-time synchronization
function cleanObject(obj: any): any {
  if (obj === null || obj === undefined) return null;
  if (Array.isArray(obj)) {
    return obj.map(cleanObject);
  }
  if (typeof obj === 'object') {
    const cleaned: any = {};
    for (const key of Object.keys(obj)) {
      if (obj[key] !== undefined) {
        cleaned[key] = cleanObject(obj[key]);
      }
    }
    return cleaned;
  }
  return obj;
}

async function getProperties(): Promise<Property[]> {
  try {
    const colRef = collection(db, 'properties');
    const snapshot = await getDocs(colRef);
    
    // Check if settings doc exists (meaning we've initialized before)
    const settingsRef = doc(db, 'settings', 'global');
    const settingsSnap = await getDoc(settingsRef);
    const alreadyInitialized = settingsSnap.exists();

    if (!snapshot.empty) {
      const list: Property[] = [];
      const initial = getInitialData();
      for (const docObj of snapshot.docs) {
        const data = docObj.data() as Property;
        const initialProp = initial.properties.find(p => p.id === docObj.id);
        let updated = false;

        if (initialProp) {
          if (!data.ownerPhone && initialProp.ownerPhone) {
            data.ownerPhone = initialProp.ownerPhone;
            updated = true;
          }
          if (!data.ownerName && initialProp.ownerName) {
            data.ownerName = initialProp.ownerName;
            updated = true;
          }
          if (!data.ownerBio && initialProp.ownerBio) {
            data.ownerBio = initialProp.ownerBio;
            updated = true;
          }
          if (!data.ownerPhoto && initialProp.ownerPhoto) {
            data.ownerPhoto = initialProp.ownerPhoto;
            updated = true;
          }
        }

        const fullProperty = { id: docObj.id, ...data } as Property;
        if (updated) {
          console.log(`Migrating/updating owner information for property ${docObj.id}...`);
          await saveProperty(fullProperty);
        }
        list.push(fullProperty);
      }
      return list;
    } else if (alreadyInitialized) {
      // If initialized before and now empty, the user explicitly deleted all properties. Let it be empty.
      return [];
    }
  } catch (err) {
    console.error('Error fetching properties from Firestore:', err);
  }

  // Initial seeding to Firestore if empty (keeps the user's chácaras always populated on first load)
  console.log('Seeding initial properties to Firestore...');
  const initial = getInitialData();
  for (const prop of initial.properties) {
    await saveProperty(prop);
  }
  // Save default global settings to mark as initialized
  await saveGlobalSettings({ globalTitle: 'EASY BOOKING' });
  return initial.properties;
}

async function getProperty(id: string): Promise<Property | null> {
  try {
    const docRef = doc(db, 'properties', id);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
      return { id, ...docSnap.data() } as Property;
    }
  } catch (err) {
    console.error(`Error getting property ${id} from Firestore:`, err);
  }
  return null;
}

async function saveProperty(property: Property): Promise<void> {
  try {
    const docRef = doc(db, 'properties', property.id);
    await setDoc(docRef, cleanObject(property));
  } catch (err) {
    console.error(`Error saving property ${property.id} to Firestore:`, err);
  }
}

async function deleteProperty(id: string): Promise<void> {
  try {
    const docRef = doc(db, 'properties', id);
    await deleteDoc(docRef);
  } catch (err) {
    console.error(`Error deleting property ${id} from Firestore:`, err);
  }
}

async function getGlobalSettings(): Promise<any> {
  const defaultSettings = {
    globalTitle: 'EASY BOOKING',
    heroBackground: 'https://images.unsplash.com/photo-1448375240586-882707db888b?w=1600',
    heroBadge: 'Reservas de Temporada e Fins de Semana',
    heroTitle: 'Encontre o Refúgio Perfeito para o seu Descanso',
    heroDescription: 'Chácaras exclusivas com infraestrutura completa, piscinas aquecidas, áreas gourmets de alto padrão, salão de jogos e total privacidade. Reserve direto com o proprietário.',
    adminPassword: 'admin123'
  };
  try {
    const docRef = doc(db, 'settings', 'global');
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
      return { ...defaultSettings, ...docSnap.data() };
    }
  } catch (err) {
    console.error('Error getting global settings from Firestore:', err);
  }
  return defaultSettings;
}

async function saveGlobalSettings(settings: any): Promise<void> {
  try {
    const docRef = doc(db, 'settings', 'global');
    await setDoc(docRef, cleanObject(settings));
  } catch (err) {
    console.error('Error saving global settings to Firestore:', err);
  }
}

// --- API ENDPOINTS ---

// 0. Get and Update global settings
app.get('/api/settings', async (req, res) => {
  const settings = await getGlobalSettings();
  res.json(settings);
});

app.post('/api/settings', async (req, res) => {
  const body = req.body || {};
  const current = await getGlobalSettings();
  
  const updated = {
    globalTitle: body.globalTitle !== undefined ? body.globalTitle : current.globalTitle,
    heroBackground: body.heroBackground !== undefined ? body.heroBackground : current.heroBackground,
    heroBadge: body.heroBadge !== undefined ? body.heroBadge : current.heroBadge,
    heroTitle: body.heroTitle !== undefined ? body.heroTitle : current.heroTitle,
    heroDescription: body.heroDescription !== undefined ? body.heroDescription : current.heroDescription,
    adminPassword: body.adminPassword !== undefined ? body.adminPassword : current.adminPassword,
  };

  if (!updated.globalTitle || updated.globalTitle.trim() === '') {
    return res.status(400).json({ error: 'Título é obrigatório.' });
  }

  await saveGlobalSettings(updated);
  res.json({ success: true, settings: updated });
});

// 1. Get all properties (and all sub-resources: bookings, reviews, chats)
app.get('/api/properties', async (req, res) => {
  const properties = await getProperties();
  res.json(properties);
});

// 2. Add or update a property
app.post('/api/properties', async (req, res) => {
  const propertyData = req.body as Property;
  if (!propertyData.id || !propertyData.name) {
    return res.status(400).json({ error: 'ID (slug) e Nome da propriedade são obrigatórios.' });
  }

  const existing = await getProperty(propertyData.id);

  const updatedProperty: Property = {
    ...propertyData,
    bookings: propertyData.bookings || [],
    reviews: propertyData.reviews || [],
    chats: propertyData.chats || [],
    unavailableDates: propertyData.unavailableDates || [],
    customRates: propertyData.customRates || {},
    amenities: propertyData.amenities || [],
    images: propertyData.images || [],
    minimumNights: propertyData.minimumNights !== undefined ? Number(propertyData.minimumNights) : 1,
  };

  if (existing) {
    // Preserve existing sub-collections if they are not provided in the update
    updatedProperty.bookings = propertyData.bookings !== undefined ? propertyData.bookings : existing.bookings;
    updatedProperty.reviews = propertyData.reviews !== undefined ? propertyData.reviews : existing.reviews;
    updatedProperty.chats = propertyData.chats !== undefined ? propertyData.chats : existing.chats;
  }

  await saveProperty(updatedProperty);
  res.json(updatedProperty);
});

// 3. Delete a property
app.delete('/api/properties/:id', async (req, res) => {
  const { id } = req.params;
  const existing = await getProperty(id);

  if (!existing) {
    return res.status(404).json({ error: 'Propriedade não encontrada.' });
  }

  await deleteProperty(id);
  res.json({ success: true, message: 'Propriedade excluída com sucesso.' });
});

// 4. Create a booking for a property
app.post('/api/properties/:id/bookings', async (req, res) => {
  const { id } = req.params;
  const booking = req.body as Booking;
  
  if (!booking.clientName || !booking.startDate || !booking.endDate || !booking.totalPrice) {
    return res.status(400).json({ error: 'Campos obrigatórios do agendamento estão ausentes.' });
  }

  const property = await getProperty(id);

  if (!property) {
    return res.status(404).json({ error: 'Propriedade não encontrada.' });
  }

  // Generate an ID for booking
  const newBooking: Booking = {
    ...booking,
    id: booking.id || 'b-' + Math.random().toString(36).substr(2, 9),
    status: booking.status || 'pending',
    createdAt: new Date().toISOString(),
  };

  property.bookings = property.bookings || [];
  property.bookings.push(newBooking);

  // If booking is immediately confirmed or pending, we block the dates so other clients see them
  // Generate date list between start and end date (inclusive)
  const start = new Date(newBooking.startDate + 'T00:00:00');
  const end = new Date(newBooking.endDate + 'T00:00:00');
  const dates: string[] = [];
  
  for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
    const dateStr = d.toISOString().split('T')[0];
    dates.push(dateStr);
  }

  // Add to unavailable dates to block them
  property.unavailableDates = Array.from(new Set([...(property.unavailableDates || []), ...dates]));

  await saveProperty(property);
  res.json(newBooking);
});

// 5. Update a booking status (confirm or cancel)
app.post('/api/properties/:id/bookings/:bookingId/status', async (req, res) => {
  const { id, bookingId } = req.params;
  const { status } = req.body as { status: 'confirmed' | 'cancelled' | 'pending' };

  if (!status) {
    return res.status(400).json({ error: 'Status é obrigatório.' });
  }

  const property = await getProperty(id);

  if (!property) {
    return res.status(404).json({ error: 'Propriedade não encontrada.' });
  }

  property.bookings = property.bookings || [];
  const booking = property.bookings.find((b) => b.id === bookingId);
  if (!booking) {
    return res.status(404).json({ error: 'Agendamento não encontrado.' });
  }

  const oldStatus = booking.status;
  booking.status = status;

  // Handle dates unblocking if cancelled
  if (status === 'cancelled') {
    // Generate dates to remove
    const start = new Date(booking.startDate + 'T00:00:00');
    const end = new Date(booking.endDate + 'T00:00:00');
    const datesToRemove: string[] = [];
    for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
      datesToRemove.push(d.toISOString().split('T')[0]);
    }

    // Remove from unavailableDates
    property.unavailableDates = (property.unavailableDates || []).filter(
      (d) => !datesToRemove.includes(d)
    );
  } else if (status === 'confirmed' && oldStatus === 'cancelled') {
    // Re-block dates
    const start = new Date(booking.startDate + 'T00:00:00');
    const end = new Date(booking.endDate + 'T00:00:00');
    const datesToBlock: string[] = [];
    for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
      datesToBlock.push(d.toISOString().split('T')[0]);
    }
    property.unavailableDates = Array.from(new Set([...(property.unavailableDates || []), ...datesToBlock]));
  }

  await saveProperty(property);
  res.json(booking);
});

// 6. Submit a review
app.post('/api/properties/:id/reviews', async (req, res) => {
  const { id } = req.params;
  const review = req.body as Review;

  if (!review.authorName || !review.rating || !review.comment) {
    return res.status(400).json({ error: 'Nome, nota e comentário são obrigatórios.' });
  }

  const property = await getProperty(id);

  if (!property) {
    return res.status(404).json({ error: 'Propriedade não encontrada.' });
  }

  const newReview: Review = {
    ...review,
    id: 'r-' + Math.random().toString(36).substr(2, 9),
    createdAt: new Date().toISOString(),
  };

  property.reviews = property.reviews || [];
  property.reviews.unshift(newReview); // Newest reviews first
  await saveProperty(property);
  res.json(newReview);
});

// 7. Send chat message & trigger simulated/Gemini co-host response
app.post('/api/properties/:id/chat', async (req, res) => {
  const { id } = req.params;
  const message = req.body as ChatMessage;

  if (!message.message || !message.sender) {
    return res.status(400).json({ error: 'Mensagem e remetente são obrigatórios.' });
  }

  const property = await getProperty(id);

  if (!property) {
    return res.status(404).json({ error: 'Propriedade não encontrada.' });
  }

  const newMessage: ChatMessage = {
    ...message,
    id: 'm-' + Math.random().toString(36).substr(2, 9),
    createdAt: new Date().toISOString(),
    read: message.sender === 'owner', // Owner messages are read by client immediately, client messages marked unread for owner
  };

  property.chats = property.chats || [];
  property.chats.push(newMessage);

  await saveProperty(property);
  res.json({ clientMessage: newMessage, coHostReply: null });
});

// 8. Mark chat messages for a property as read
app.post('/api/properties/:id/chat/read', async (req, res) => {
  const { id } = req.params;
  const { sender } = req.body as { sender: 'client' | 'owner' }; // which sender's messages should be marked read?

  if (!sender) {
    return res.status(400).json({ error: 'Sender parameter is required' });
  }

  const property = await getProperty(id);

  if (!property) {
    return res.status(404).json({ error: 'Propriedade não encontrada.' });
  }

  property.chats = (property.chats || []).map((m) => {
    if (m.sender === sender) {
      return { ...m, read: true };
    }
    return m;
  });

  await saveProperty(property);
  res.json({ success: true });
});

// 9. Block/unblock custom dates and set custom rates
app.post('/api/properties/:id/dates', async (req, res) => {
  const { id } = req.params;
  const { unavailableDates, customRates } = req.body as {
    unavailableDates?: string[];
    customRates?: Record<string, number>;
  };

  const property = await getProperty(id);

  if (!property) {
    return res.status(404).json({ error: 'Propriedade não encontrada.' });
  }

  if (unavailableDates !== undefined) {
    property.unavailableDates = unavailableDates;
  }
  if (customRates !== undefined) {
    property.customRates = customRates;
  }

  await saveProperty(property);
  res.json(property);
});

// 10. Upload property image (Base64 file uploader)
app.post('/api/upload', async (req, res) => {
  const { filename, base64 } = req.body as { filename: string; base64: string };
  if (!filename || !base64) {
    return res.status(400).json({ error: 'Nome do arquivo e dados em base64 são obrigatórios.' });
  }

  try {
    // Save image to the Firestore 'settings' collection using a unique img_ prefix.
    // This leverages the existing 'settings' collection rule (allow read, write: if true) in firestore.rules
    const imgId = `img_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const docRef = doc(db, 'settings', imgId);
    await setDoc(docRef, { base64 });
    
    // Return a persistent API URL pointing to the newly created document
    res.json({ url: `/api/images/${imgId}` });
  } catch (err) {
    console.error('Error saving uploaded file to Firestore:', err);
    res.status(500).json({ error: 'Erro interno ao salvar arquivo na nuvem.' });
  }
});

// 11. Serve uploaded images directly from Firestore with caching
app.get('/api/images/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const docRef = doc(db, 'settings', id);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
      const data = docSnap.data() as { base64: string };
      const base64Str = data.base64;
      
      const matches = base64Str.match(/^data:([A-Za-z-+\/]+);base64,(.+)$/);
      if (matches && matches.length === 3) {
        const contentType = matches[1];
        const buffer = Buffer.from(matches[2], 'base64');
        res.setHeader('Content-Type', contentType);
        // Enable robust browser caching (30 days) to optimize loading performance
        res.setHeader('Cache-Control', 'public, max-age=2592000');
        return res.send(buffer);
      }
    }
    res.status(404).send('Imagem não encontrada');
  } catch (err) {
    console.error('Error serving image from Firestore:', err);
    res.status(500).send('Erro ao buscar imagem.');
  }
});

// --- VITE MIDDLEWARE AND SPA ROUTING ---

const startServer = async () => {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on port ${PORT}`);
  });
};

startServer().catch((err) => {
  console.error('Failed to start server:', err);
});
