import { supabase, isSupabaseConfigured } from './supabaseClient';

/**
 * Storage Helper for RentiPair
 * Manages photo and document uploads to Supabase Storage with local fallback
 */

const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
const MAX_DOC_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

const ALLOWED_IMAGE_TYPES = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/avif'
];

const ALLOWED_DOC_TYPES = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'application/pdf'
];

/**
 * Validates image file type and size
 */
export function validateImageFile(file, maxSizeMB = 5) {
  if (!file) {
    return { valid: false, error: 'No file provided.' };
  }

  if (!ALLOWED_IMAGE_TYPES.includes(file.type.toLowerCase())) {
    return {
      valid: false,
      error: `Invalid file format (${file.type || 'unknown'}). Allowed formats: JPG, PNG, WEBP, AVIF.`
    };
  }

  const limitBytes = maxSizeMB * 1024 * 1024;
  if (file.size > limitBytes) {
    const sizeMB = (file.size / (1024 * 1024)).toFixed(1);
    return {
      valid: false,
      error: `File size (${sizeMB} MB) exceeds maximum allowed limit of ${maxSizeMB} MB.`
    };
  }

  return { valid: true };
}

/**
 * Validates document file type and size
 */
export function validateDocumentFile(file, maxSizeMB = 10) {
  if (!file) {
    return { valid: false, error: 'No file provided.' };
  }

  if (!ALLOWED_DOC_TYPES.includes(file.type.toLowerCase())) {
    return {
      valid: false,
      error: `Invalid document format (${file.type || 'unknown'}). Allowed formats: PDF, JPG, PNG.`
    };
  }

  const limitBytes = maxSizeMB * 1024 * 1024;
  if (file.size > limitBytes) {
    const sizeMB = (file.size / (1024 * 1024)).toFixed(1);
    return {
      valid: false,
      error: `Document size (${sizeMB} MB) exceeds maximum allowed limit of ${maxSizeMB} MB.`
    };
  }

  return { valid: true };
}

/**
 * Helper to convert file to data URL (for fallback / local preview)
 */
function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => resolve(e.target.result);
    reader.onerror = (err) => reject(err);
    reader.readAsDataURL(file);
  });
}

/**
 * Uploads an equipment photo to Supabase Storage
 * Bucket: 'equipment-images' (Private; accessed via authorized signed URLs)
 * Returns the storage path (`userId/timestamp_filename`)
 */
export async function uploadEquipmentImage(file, userId) {
  const validation = validateImageFile(file, 5);
  if (!validation.valid) {
    throw new Error(validation.error);
  }

  const sanitizedName = file.name.replace(/[^a-zA-Z0-9.-]/g, '_');
  const filePath = `${userId}/${Date.now()}_${sanitizedName}`;

  if (isSupabaseConfigured) {
    const { data, error } = await supabase.storage
      .from('equipment-images')
      .upload(filePath, file, {
        cacheControl: '3600',
        upsert: true
      });

    if (error) {
      throw new Error(error.message || 'Failed to upload image to Supabase Storage.');
    }

    return data.path;
  }

  return await fileToDataUrl(file);
}

const signedEquipmentUrlCache = new Map();

/**
 * Resolves an equipment image storage path (or legacy URL) to a signed URL.
 */
export async function getSignedEquipmentImageUrl(pathOrUrl, expiresSeconds = 600) {
  if (!pathOrUrl) return null;
  if (
    pathOrUrl.startsWith('data:') ||
    pathOrUrl.startsWith('blob:') ||
    pathOrUrl.startsWith('/')
  ) {
    return pathOrUrl;
  }

  let storagePath = pathOrUrl;
  if (pathOrUrl.startsWith('http://') || pathOrUrl.startsWith('https://')) {
    const marker = '/equipment-images/';
    const idx = pathOrUrl.indexOf(marker);
    if (idx === -1) {
      return pathOrUrl;
    }
    storagePath = decodeURIComponent(pathOrUrl.slice(idx + marker.length).split('?')[0]);
  }

  if (!isSupabaseConfigured) return null;

  const cached = signedEquipmentUrlCache.get(storagePath);
  if (cached && cached.expiresAt > Date.now() + 15000) {
    return cached.url;
  }

  try {
    const { data, error } = await supabase.storage
      .from('equipment-images')
      .createSignedUrl(storagePath, expiresSeconds);

    if (error || !data?.signedUrl) return null;

    signedEquipmentUrlCache.set(storagePath, {
      url: data.signedUrl,
      expiresAt: Date.now() + expiresSeconds * 1000
    });
    return data.signedUrl;
  } catch {
    return null;
  }
}

/**
 * Uploads a profile avatar
 * Bucket: 'avatars' (Public)
 */
export async function uploadProfileAvatar(file, userId) {
  const validation = validateImageFile(file, 4);
  if (!validation.valid) {
    throw new Error(validation.error);
  }

  const sanitizedName = file.name.replace(/[^a-zA-Z0-9.-]/g, '_');
  const filePath = `${userId}/${Date.now()}_${sanitizedName}`;

  if (isSupabaseConfigured) {
    try {
      const { data, error } = await supabase.storage
        .from('avatars')
        .upload(filePath, file, {
          cacheControl: '3600',
          upsert: true
        });

      if (error) {
        console.error('Avatar storage upload error:', error);
        return await fileToDataUrl(file);
      }

      const { data: urlData } = supabase.storage
        .from('avatars')
        .getPublicUrl(data.path);

      return urlData?.publicUrl || filePath;
    } catch (err) {
      return await fileToDataUrl(file);
    }
  }

  return await fileToDataUrl(file);
}

/**
 * Uploads a technician portfolio sample
 * Bucket: 'technician-portfolio' (Public)
 */
export async function uploadTechnicianPortfolio(file, userId) {
  const validation = validateImageFile(file, 5);
  if (!validation.valid) {
    throw new Error(validation.error);
  }

  const sanitizedName = file.name.replace(/[^a-zA-Z0-9.-]/g, '_');
  const filePath = `${userId}/${Date.now()}_${sanitizedName}`;

  if (isSupabaseConfigured) {
    try {
      const { data, error } = await supabase.storage
        .from('technician-portfolio')
        .upload(filePath, file, {
          cacheControl: '3600',
          upsert: true
        });

      if (error) {
        return await fileToDataUrl(file);
      }

      const { data: urlData } = supabase.storage
        .from('technician-portfolio')
        .getPublicUrl(data.path);

      return urlData?.publicUrl || filePath;
    } catch (err) {
      return await fileToDataUrl(file);
    }
  }

  return await fileToDataUrl(file);
}

/**
 * Uploads a sensitive technician verification document (Aadhaar, Cert, etc.)
 * Bucket: 'technician-verifications' (Private)
 */
export async function uploadTechnicianVerificationDoc(file, userId) {
  const validation = validateDocumentFile(file, 10);
  if (!validation.valid) {
    throw new Error(validation.error);
  }

  const sanitizedName = file.name.replace(/[^a-zA-Z0-9.-]/g, '_');
  const filePath = `${userId}/${Date.now()}_${sanitizedName}`;

  if (isSupabaseConfigured) {
    try {
      const { data, error } = await supabase.storage
        .from('technician-verifications')
        .upload(filePath, file, {
          cacheControl: '3600',
          upsert: true
        });

      if (error) {
        console.error('Verification doc storage error:', error);
        return `private_doc://${filePath}`;
      }

      return data.path;
    } catch (err) {
      return `private_doc://${filePath}`;
    }
  }

  return `local_secure_doc://${filePath}`;
}

/**
 * Uploads a seller ownership verification document to private bucket 'seller-verifications'
 */
export async function uploadSellerVerificationDoc(file, userId) {
  const validation = validateDocumentFile(file, 10);
  if (!validation.valid) {
    throw new Error(validation.error);
  }

  const sanitizedName = file.name.replace(/[^a-zA-Z0-9.-]/g, '_');
  const filePath = `${userId}/${Date.now()}_${sanitizedName}`;

  if (isSupabaseConfigured) {
    const { data, error } = await supabase.storage
      .from('seller-verifications')
      .upload(filePath, file, {
        cacheControl: '3600',
        upsert: true
      });

    if (error) {
      throw new Error(error.message || 'Failed to upload verification document to private storage.');
    }

    return data.path;
  }

  throw new Error('Supabase Storage is not configured. Cannot upload private verification document.');
}

/**
 * Generates a short-lived signed URL + metadata for viewing/downloading a private verification document
 * (Protected by Supabase Storage RLS: accessible only to owner or Master Admin)
 */
export async function getSignedVerificationDocDetails(bucket, filePath) {
  if (!filePath) {
    return { url: null, error: 'No verification document was attached to this application.', fileName: '' };
  }
  if (filePath.startsWith('private_doc://') || filePath.startsWith('local_secure_doc://')) {
    return {
      url: null,
      error: 'This application contains a legacy placeholder path rather than a stored file. Request additional information so the applicant can re-upload their document.',
      fileName: filePath.split('/').pop() || 'document'
    };
  }
  if (!isSupabaseConfigured) {
    return { url: null, error: 'Supabase Storage is not configured.', fileName: '' };
  }

  let cleanPath = filePath.replace(/^\/+/, '');
  if (cleanPath.startsWith(`${bucket}/`)) {
    cleanPath = cleanPath.slice(bucket.length + 1);
  }
  const fileName = cleanPath.split('/').pop() || 'verification-document';

  try {
    const { data, error } = await supabase.storage
      .from(bucket)
      .createSignedUrl(cleanPath, 600);
    if (error || !data?.signedUrl) {
      return {
        url: null,
        error: error?.message || 'Unable to generate signed URL. Verify Storage RLS permissions and that the file exists.',
        fileName
      };
    }
    return { url: data.signedUrl, error: null, fileName };
  } catch (err) {
    return { url: null, error: err?.message || 'Failed to load private document.', fileName };
  }
}

export async function getSignedVerificationDocUrl(bucket, filePath) {
  const res = await getSignedVerificationDocDetails(bucket, filePath);
  return res.url;
}
