import { initializeApp } from 'firebase/app';
import { getFirestore, doc, getDoc, setDoc, collection, getDocs, deleteDoc } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import { Property, Review, ChatMessage } from '../types';
import { getInitialData } from '../initialData';

// Initialize Firebase client-side
const firebaseApp = initializeApp(firebaseConfig);
const db = getFirestore(firebaseApp);

// Clean undefined values from object before writing to Firestore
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

// Utility to fetch and cache image from Firestore settings collection
async function resolveImage(url: string): Promise<string> {
  if (url && url.startsWith('/api/images/')) {
    const imgId = url.replace('/api/images/', '');
    try {
      // Check localStorage cache first to avoid redundant Firestore reads
      const cacheKey = `img_cache_${imgId}`;
      const cached = localStorage.getItem(cacheKey);
      if (cached) return cached;

      const docRef = doc(db, 'settings', imgId);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        const data = docSnap.data() as { base64: string };
        if (data && data.base64) {
          try {
            localStorage.setItem(cacheKey, data.base64);
          } catch (e) {
            // Ignore quota errors
          }
          return data.base64;
        }
      }
    } catch (err) {
      console.error(`Error resolving image client-side for ${imgId}:`, err);
    }
  }
  return url;
}

// Global default settings
const defaultSettings = {
  globalTitle: 'EASY BOOKING',
  heroBackground: 'https://images.unsplash.com/photo-1448375240586-882707db888b?w=1600',
  heroBadge: 'Reservas de Temporada e Fins de Semana',
  heroTitle: 'Encontre o Refúgio Perfeito para o seu Descanso',
  heroDescription: 'Chácaras exclusivas com infraestrutura completa, piscinas aquecidas, áreas gourmets de alto padrão, salão de jogos e total privacidade. Reserve direto com o proprietário.',
  adminPassword: 'admin123'
};

export const api = {
  // Fetch global settings
  async getSettings(): Promise<any> {
    try {
      const docRef = doc(db, 'settings', 'global');
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        const data = { ...defaultSettings, ...docSnap.data() };
        if (data.heroBackground) {
          data.heroBackground = await resolveImage(data.heroBackground);
        }
        return data;
      }
    } catch (err) {
      console.error('Error getting settings:', err);
    }
    return defaultSettings;
  },

  // Save global settings
  async saveSettings(settings: any): Promise<void> {
    try {
      const cleanSettings = { ...settings };
      if (cleanSettings.heroBackground && (cleanSettings.heroBackground.startsWith('data:') || cleanSettings.heroBackground.length > 1000)) {
        try {
          let base64Data = cleanSettings.heroBackground;
          if (!cleanSettings.heroBackground.startsWith('data:')) {
            base64Data = `data:image/jpeg;base64,${cleanSettings.heroBackground}`;
          }
          const filename = `hero_${Date.now()}_${Math.random().toString(36).substr(2, 5)}.jpg`;
          const uploadResult = await api.uploadImage(filename, base64Data);
          cleanSettings.heroBackground = uploadResult.url;
        } catch (uploadErr) {
          console.error('Error auto-uploading base64 heroBackground in saveSettings:', uploadErr);
        }
      }
      const docRef = doc(db, 'settings', 'global');
      await setDoc(docRef, cleanObject(cleanSettings));
    } catch (err) {
      console.error('Error saving settings:', err);
      throw err;
    }
  },

  // Fetch all properties (with automatic seeding and image resolving)
  async getProperties(): Promise<Property[]> {
    try {
      const colRef = collection(db, 'properties');
      const snapshot = await getDocs(colRef);

      // Check if global settings exists to see if DB is initialized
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

          // Hydrate missing owner properties from original initialData template if missing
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
            await this.saveProperty(fullProperty);
          }

          // Resolve image URLs to base64
          if (fullProperty.images) {
            fullProperty.images = await Promise.all(
              fullProperty.images.map(img => resolveImage(img))
            );
          }
          if (fullProperty.ownerPhoto) {
            fullProperty.ownerPhoto = await resolveImage(fullProperty.ownerPhoto);
          }

          list.push(fullProperty);
        }
        return list;
      } else if (alreadyInitialized) {
        return [];
      }
    } catch (err) {
      console.error('Error getting properties:', err);
    }

    // Database is empty/not-initialized: seed and return initial data
    console.log('Seeding properties to Firestore client-side...');
    const initial = getInitialData();
    for (const prop of initial.properties) {
      const docRef = doc(db, 'properties', prop.id);
      await setDoc(docRef, cleanObject(prop));
    }
    await setDoc(doc(db, 'settings', 'global'), cleanObject({ globalTitle: 'EASY BOOKING' }));
    return initial.properties;
  },

  // Save/Update property
  async saveProperty(property: Property): Promise<void> {
    try {
      const cleanProperty = { ...property };

      // Convert any base64 images inside `images` array to /api/images/imgId references stored in settings collection
      if (cleanProperty.images) {
        cleanProperty.images = await Promise.all(
          cleanProperty.images.map(async (img) => {
            if (img && (img.startsWith('data:') || img.length > 1000)) {
              try {
                let base64Data = img;
                if (!img.startsWith('data:')) {
                  base64Data = `data:image/jpeg;base64,${img}`;
                }
                const filename = `prop_${Date.now()}_${Math.random().toString(36).substr(2, 5)}.jpg`;
                const uploadResult = await api.uploadImage(filename, base64Data);
                return uploadResult.url;
              } catch (uploadErr) {
                console.error('Error auto-uploading base64 image in saveProperty:', uploadErr);
              }
            }
            return img;
          })
        );
      }

      // Convert base64 ownerPhoto to reference
      if (cleanProperty.ownerPhoto && (cleanProperty.ownerPhoto.startsWith('data:') || cleanProperty.ownerPhoto.length > 1000)) {
        try {
          let base64Data = cleanProperty.ownerPhoto;
          if (!cleanProperty.ownerPhoto.startsWith('data:')) {
            base64Data = `data:image/jpeg;base64,${cleanProperty.ownerPhoto}`;
          }
          const filename = `owner_${Date.now()}_${Math.random().toString(36).substr(2, 5)}.jpg`;
          const uploadResult = await api.uploadImage(filename, base64Data);
          cleanProperty.ownerPhoto = uploadResult.url;
        } catch (uploadErr) {
          console.error('Error auto-uploading base64 ownerPhoto in saveProperty:', uploadErr);
        }
      }

      const docRef = doc(db, 'properties', cleanProperty.id);
      await setDoc(docRef, cleanObject(cleanProperty));
    } catch (err) {
      console.error(`Error saving property ${property.id}:`, err);
      throw err;
    }
  },

  // Delete property
  async deleteProperty(id: string): Promise<void> {
    try {
      const docRef = doc(db, 'properties', id);
      await deleteDoc(docRef);
    } catch (err) {
      console.error(`Error deleting property ${id}:`, err);
      throw err;
    }
  },

  // Add booking to a property
  async addBooking(propertyId: string, booking: any): Promise<any> {
    try {
      const docRef = doc(db, 'properties', propertyId);
      const snap = await getDoc(docRef);
      if (!snap.exists()) {
        throw new Error('Propriedade não encontrada.');
      }
      const property = snap.data() as Property;
      property.bookings = property.bookings || [];
      
      const newBooking = {
        ...booking,
        id: 'b-' + Math.random().toString(36).substr(2, 9),
        createdAt: new Date().toISOString()
      };
      
      property.bookings.push(newBooking);

      // Block dates automatically
      const start = new Date(booking.startDate + 'T00:00:00');
      const end = new Date(booking.endDate + 'T00:00:00');
      const datesToBlock: string[] = [];
      for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
        datesToBlock.push(d.toISOString().split('T')[0]);
      }
      property.unavailableDates = Array.from(new Set([...(property.unavailableDates || []), ...datesToBlock]));

      await setDoc(docRef, cleanObject(property));
      return newBooking;
    } catch (err) {
      console.error('Error adding booking:', err);
      throw err;
    }
  },

  // Update booking status
  async updateBookingStatus(propertyId: string, bookingId: string, status: 'pending' | 'confirmed' | 'cancelled'): Promise<any> {
    try {
      const docRef = doc(db, 'properties', propertyId);
      const snap = await getDoc(docRef);
      if (!snap.exists()) {
        throw new Error('Propriedade não encontrada.');
      }
      const property = snap.data() as Property;
      property.bookings = property.bookings || [];
      const booking = property.bookings.find(b => b.id === bookingId);
      if (!booking) {
        throw new Error('Agendamento não encontrado.');
      }

      const oldStatus = booking.status;
      booking.status = status;

      // Handle unblocking of dates if booking is cancelled
      if (status === 'cancelled') {
        const start = new Date(booking.startDate + 'T00:00:00');
        const end = new Date(booking.endDate + 'T00:00:00');
        const datesToRemove: string[] = [];
        for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
          datesToRemove.push(d.toISOString().split('T')[0]);
        }
        property.unavailableDates = (property.unavailableDates || []).filter(
          d => !datesToRemove.includes(d)
        );
      } else if (status === 'confirmed' && oldStatus === 'cancelled') {
        const start = new Date(booking.startDate + 'T00:00:00');
        const end = new Date(booking.endDate + 'T00:00:00');
        const datesToBlock: string[] = [];
        for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
          datesToBlock.push(d.toISOString().split('T')[0]);
        }
        property.unavailableDates = Array.from(new Set([...(property.unavailableDates || []), ...datesToBlock]));
      }

      await setDoc(docRef, cleanObject(property));
      return booking;
    } catch (err) {
      console.error('Error updating booking status:', err);
      throw err;
    }
  },

  // Add review
  async addReview(propertyId: string, review: Omit<Review, 'id' | 'createdAt'>): Promise<Review> {
    try {
      const docRef = doc(db, 'properties', propertyId);
      const snap = await getDoc(docRef);
      if (!snap.exists()) {
        throw new Error('Propriedade não encontrada.');
      }
      const property = snap.data() as Property;
      const newReview: Review = {
        ...review,
        id: 'r-' + Math.random().toString(36).substr(2, 9),
        createdAt: new Date().toISOString()
      };
      property.reviews = property.reviews || [];
      property.reviews.unshift(newReview);
      await setDoc(docRef, cleanObject(property));
      return newReview;
    } catch (err) {
      console.error('Error adding review:', err);
      throw err;
    }
  },

  // Send Chat message
  async sendChatMessage(propertyId: string, message: ChatMessage): Promise<any> {
    try {
      const docRef = doc(db, 'properties', propertyId);
      const snap = await getDoc(docRef);
      if (!snap.exists()) {
        throw new Error('Propriedade não encontrada.');
      }
      const property = snap.data() as Property;
      const newMessage: ChatMessage = {
        ...message,
        id: 'm-' + Math.random().toString(36).substr(2, 9),
        createdAt: new Date().toISOString(),
        read: message.sender === 'owner'
      };
      property.chats = property.chats || [];
      property.chats.push(newMessage);
      await setDoc(docRef, cleanObject(property));
      return { clientMessage: newMessage, coHostReply: null };
    } catch (err) {
      console.error('Error sending chat message:', err);
      throw err;
    }
  },

  // Mark messages as read
  async markChatAsRead(propertyId: string, sender: 'client' | 'owner'): Promise<any> {
    try {
      const docRef = doc(db, 'properties', propertyId);
      const snap = await getDoc(docRef);
      if (!snap.exists()) {
        throw new Error('Propriedade não encontrada.');
      }
      const property = snap.data() as Property;
      property.chats = (property.chats || []).map(m => {
        if (m.sender === sender) {
          return { ...m, read: true };
        }
        return m;
      });
      await setDoc(docRef, cleanObject(property));
      return { success: true };
    } catch (err) {
      console.error('Error marking chat as read:', err);
      throw err;
    }
  },

  // Update property dates/rates
  async updatePropertyDates(propertyId: string, payload: { unavailableDates?: string[]; customRates?: Record<string, number> }): Promise<void> {
    try {
      const docRef = doc(db, 'properties', propertyId);
      const snap = await getDoc(docRef);
      if (!snap.exists()) {
        throw new Error('Propriedade não encontrada.');
      }
      const property = snap.data() as Property;
      if (payload.unavailableDates !== undefined) {
        property.unavailableDates = payload.unavailableDates;
      }
      if (payload.customRates !== undefined) {
        property.customRates = payload.customRates;
      }
      await setDoc(docRef, cleanObject(property));
    } catch (err) {
      console.error('Error updating property dates:', err);
      throw err;
    }
  },

  // Base64 file uploader to Firestore settings collection
  async uploadImage(filename: string, base64: string): Promise<any> {
    try {
      const imgId = `img_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      const docRef = doc(db, 'settings', imgId);
      await setDoc(docRef, { base64 });
      
      // Store in client-side cache immediately
      try {
        localStorage.setItem(`img_cache_${imgId}`, base64);
      } catch (e) {
        // Ignore quota errors
      }
      
      return { url: `/api/images/${imgId}` };
    } catch (err) {
      console.error('Error uploading image client-side:', err);
      throw err;
    }
  }
};
