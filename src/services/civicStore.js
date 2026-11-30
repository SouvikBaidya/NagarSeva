import {
  addDoc,
  collection,
  doc,
  onSnapshot,
  orderBy,
  query,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../lib/firebase';
import { encodeGeohash } from '../lib/geohash';
import { buildSeedIssues } from '../data/seedData';
import { getMunicipalityByCityId } from '../data/wardsData';

const STORAGE_KEY = 'nagarseva_civic_issues_v1';
const COLLECTION_NAME = 'complaints';
const CHANNEL_NAME = 'nagarseva_civic_sync';
const MAX_IMAGE_WIDTH = 640;
const INITIAL_JPEG_QUALITY = 0.65;
const MAX_DATA_URL_BYTES = 150 * 1024;

function readLocalIssues() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch {
    // ignore storage errors
  }
  const seeded = buildSeedIssues();
  writeLocalIssues(seeded);
  return seeded;
}

function writeLocalIssues(issues) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(issues));
    window.dispatchEvent(new CustomEvent('nagarseva-issues-updated'));
    if (typeof BroadcastChannel !== 'undefined') {
      const ch = new BroadcastChannel(CHANNEL_NAME);
      ch.postMessage({ type: 'sync' });
      ch.close();
    }
  } catch {
    // ignore storage errors
  }
}

export async function compressImageToDataUrl(file) {
  if (!file) return null;

  const imageUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = reject;
      el.src = imageUrl;
    });

    const scale = img.width > MAX_IMAGE_WIDTH ? MAX_IMAGE_WIDTH / img.width : 1;
    const targetWidth = Math.max(1, Math.round(img.width * scale));
    const targetHeight = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetWidth;
    canvas.height = targetHeight;

    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

    let quality = INITIAL_JPEG_QUALITY;
    let dataUrl = canvas.toDataURL('image/jpeg', quality);

    while (dataUrl.length > MAX_DATA_URL_BYTES * 1.37 && quality > 0.3) {
      quality = Number((quality - 0.1).toFixed(2));
      dataUrl = canvas.toDataURL('image/jpeg', quality);
    }

    return dataUrl;
  } finally {
    URL.revokeObjectURL(imageUrl);
  }
}

function normalizeIssueDoc(id, data) {
  const photo = data.imageUrl || data.beforePhotoUrl || data.photoUrl || null;
  const lat = data.coordinates?.lat ?? data.lat ?? 22.5726;
  const lng = data.coordinates?.lng ?? data.lng ?? 88.3639;
  const city = data.city || (data.municipalityId ? data.municipalityId.charAt(0).toUpperCase() + data.municipalityId.slice(1) : 'Kolkata');

  return {
    ...data,
    id: data.id || id,
    docId: id,
    city,
    lat: Number(lat),
    lng: Number(lng),
    coordinates: data.coordinates || { lat: Number(lat), lng: Number(lng) },
    citizenNote: data.description ?? data.citizenNote ?? '',
    description: data.description ?? data.citizenNote ?? '',
    imageUrl: photo,
    beforePhotoUrl: photo,
    photoUrl: photo,
  };
}

export function subscribeToIssues(onUpdate, onError) {
  if (isFirebaseConfigured && db) {
    const q = query(collection(db, COLLECTION_NAME), orderBy('createdAt', 'desc'));
    return onSnapshot(
      q,
      (snapshot) => {
        const items = snapshot.docs.map((d) => normalizeIssueDoc(d.id, d.data()));
        onUpdate(items);
      },
      (err) => {
        console.error('Firestore subscription error:', err);
        if (onError) onError(err);
      }
    );
  }

  onUpdate(readLocalIssues().map((item) => normalizeIssueDoc(item.id, item)));

  const handleLocal = () =>
    onUpdate(readLocalIssues().map((item) => normalizeIssueDoc(item.id, item)));
  window.addEventListener('nagarseva-issues-updated', handleLocal);
  window.addEventListener('storage', handleLocal);

  let channel = null;
  if (typeof BroadcastChannel !== 'undefined') {
    channel = new BroadcastChannel(CHANNEL_NAME);
    channel.onmessage = handleLocal;
  }

  return () => {
    window.removeEventListener('nagarseva-issues-updated', handleLocal);
    window.removeEventListener('storage', handleLocal);
    if (channel) channel.close();
  };
}

export function subscribeToCitizenIssues(citizenUid, onUpdate, onError) {
  if (!citizenUid) {
    onUpdate([]);
    return () => {};
  }

  if (isFirebaseConfigured && db) {
    const q = query(
      collection(db, COLLECTION_NAME),
      where('citizenUid', '==', citizenUid)
    );
    return onSnapshot(
      q,
      (snapshot) => {
        const items = snapshot.docs
          .map((d) => normalizeIssueDoc(d.id, d.data()))
          .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
        onUpdate(items);
      },
      (err) => {
        console.error('Citizen reports subscription error:', err);
        if (onError) onError(err);
      }
    );
  }

  const filterLocal = () => {
    const all = readLocalIssues().map((item) => normalizeIssueDoc(item.id, item));
    onUpdate(all.filter((i) => i.citizenUid === citizenUid));
  };

  filterLocal();
  window.addEventListener('nagarseva-issues-updated', filterLocal);
  window.addEventListener('storage', filterLocal);

  let channel = null;
  if (typeof BroadcastChannel !== 'undefined') {
    channel = new BroadcastChannel(CHANNEL_NAME);
    channel.onmessage = filterLocal;
  }

  return () => {
    window.removeEventListener('nagarseva-issues-updated', filterLocal);
    window.removeEventListener('storage', filterLocal);
    if (channel) channel.close();
  };
}

export async function createCivicIssue({
  city,
  state,
  ward,
  municipalityId,
  municipalityName,
  wardNo,
  wardArea,
  category,
  lat,
  lng,
  citizenNote,
  description,
  amountPaid = null,
  officialRate = null,
  isOvercharged = false,
  citizenUid,
  citizenName,
  photoFile,
  aiResult,
}) {
  const ticketCode = `NL-${Date.now().toString(36).toUpperCase()}`;
  const geohash = encodeGeohash(lat, lng);
  const imageUrl = await compressImageToDataUrl(photoFile);
  const muniMeta = getMunicipalityByCityId(city);
  const resolvedMuniId = municipalityId || muniMeta?.id || 'kolkata';
  const resolvedMuniName = municipalityName || muniMeta?.name || `${city || 'Kolkata'} Municipal Corporation`;
  const finalDescription = (description ?? citizenNote ?? '').trim();

  const payload = {
    id: ticketCode,
    citizenUid: citizenUid || 'anonymous',
    citizenName: citizenName || 'Citizen',
    city: city || 'Kolkata',
    state: state || 'West Bengal',
    municipalityId: resolvedMuniId,
    municipalityName: resolvedMuniName,
    ward: ward || (wardNo ? `Ward ${wardNo}${wardArea ? ` (${wardArea})` : ''}` : 'Citizen GPS Pin'),
    wardNo: wardNo != null && wardNo !== '' ? Number(wardNo) : null,
    wardArea: wardArea || '',
    category,
    severity: isOvercharged ? 'high' : aiResult?.severity || 'normal',
    status: 'pending',
    lat: Number(lat),
    lng: Number(lng),
    coordinates: {
      lat: Number(lat),
      lng: Number(lng),
    },
    geohash,
    description: finalDescription,
    citizenNote: finalDescription,
    amountPaid: amountPaid != null && amountPaid !== '' ? Number(amountPaid) : null,
    officialRate: officialRate != null && officialRate !== '' ? Number(officialRate) : null,
    isOvercharged: Boolean(isOvercharged),
    detectedLanguage: aiResult?.detectedLanguage || 'en',
    englishSummary:
      aiResult?.englishSummary ||
      (isOvercharged
        ? `Parking overcharge reported: paid ₹${amountPaid} vs official ₹${officialRate}.`
        : 'Civic issue reported by citizen.'),
    recommendedAction: aiResult?.recommendedAction || 'Assign ward inspection team',
    aiMode: aiResult?.aiMode || 'local_fallback',
    imageUrl,
    beforePhotoUrl: imageUrl,
    photoUrl: imageUrl,
    afterPhotoUrl: null,
    resolutionNote: null,
    createdAt: Date.now(),
    resolvedAt: null,
  };

  if (isFirebaseConfigured && db) {
    const docRef = await addDoc(collection(db, COLLECTION_NAME), payload);
    return { ...payload, docId: docRef.id };
  }

  const current = readLocalIssues();
  writeLocalIssues([payload, ...current]);
  return payload;
}

export async function updateIssueStatus(issueId, status, docId = null) {
  if (isFirebaseConfigured && db) {
    await updateDoc(doc(db, COLLECTION_NAME, docId || issueId), { status });
  } else {
    const next = readLocalIssues().map((item) =>
      item.id === issueId ? { ...item, status } : item
    );
    writeLocalIssues(next);
  }
}

export async function resolveCivicIssue({ issueId, docId, afterPhotoFile, resolutionNote }) {
  if (!afterPhotoFile) {
    throw new Error("An 'After' verification photo is required to resolve this ticket.");
  }

  const afterPhotoUrl = await compressImageToDataUrl(afterPhotoFile);
  const resolvedAt = Date.now();

  if (isFirebaseConfigured && db) {
    await updateDoc(doc(db, COLLECTION_NAME, docId || issueId), {
      status: 'resolved',
      afterPhotoUrl,
      resolutionNote: resolutionNote || 'Issue resolved and verified on site.',
      resolvedAt,
    });
  } else {
    const next = readLocalIssues().map((item) =>
      item.id === issueId
        ? {
            ...item,
            status: 'resolved',
            afterPhotoUrl,
            resolutionNote: resolutionNote || 'Issue resolved and verified on site.',
            resolvedAt,
          }
        : item
    );
    writeLocalIssues(next);
  }
}

export async function seedKolkataAndHaldiaWards() {
  const seeds = buildSeedIssues().map((s) => normalizeIssueDoc(s.id, s));

  if (isFirebaseConfigured && db) {
    const batch = writeBatch(db);
    seeds.forEach((issue) => {
      batch.set(doc(db, COLLECTION_NAME, issue.id), issue, { merge: true });
    });
    await batch.commit();
  } else {
    const current = readLocalIssues();
    const existingIds = new Set(current.map((i) => i.id));
    const merged = [...current];
    seeds.forEach((s) => {
      if (!existingIds.has(s.id)) merged.push(s);
    });
    merged.sort((a, b) => b.createdAt - a.createdAt);
    writeLocalIssues(merged);
  }

  return seeds.length;
}