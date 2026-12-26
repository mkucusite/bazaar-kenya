import { supabase } from '@/integrations/supabase/client';
import { compressImage } from '@/lib/image-compress';

type StorageProvider = 'supabase' | 'cloudinary' | 'r2';

interface AdminSettings {
  storage_provider: StorageProvider;
  cloudinary_cloud_name: string;
  cloudinary_upload_preset: string;
  r2_public_url: string;
  r2_access_key?: string;
  r2_secret_key?: string;
  r2_bucket_name?: string;
  [key: string]: string | undefined;
}

let cachedSettings: AdminSettings | null = null;

const DEFAULT_SETTINGS: AdminSettings = {
  storage_provider: 'supabase',
  cloudinary_cloud_name: '',
  cloudinary_upload_preset: '',
  r2_public_url: '',
};


async function getSettings(): Promise<AdminSettings> {
  if (cachedSettings) return cachedSettings;

  try {
    const { data, error } = await supabase.from('admin_settings' as any).select('key, value');
    if (error || !data) return DEFAULT_SETTINGS;

    cachedSettings = {
      ...DEFAULT_SETTINGS,
      ...(Object.fromEntries((data as any[]).map((r: any) => [r.key, r.value])) as AdminSettings),
    };

    return cachedSettings;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function clearSettingsCache() {
  cachedSettings = null;
}

function normalizePublicUrl(url: string) {
  return url.replace(/\/+$/, '');
}

async function uploadToSupabase(file: File, bucket: string = 'ad-images'): Promise<string> {
  const ext = file.name.split('.').pop() || 'webp';
  const filename = `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;

  const { data, error } = await supabase.storage
    .from(bucket)
    .upload(filename, file, {
      cacheControl: '31536000',
      upsert: false,
      contentType: file.type || 'image/webp',
    });

  if (error) throw new Error(`Upload failed: ${error.message}`);

  const { data: urlData } = supabase.storage.from(bucket).getPublicUrl(data.path);
  return urlData.publicUrl;
}


async function uploadToCloudinary(file: File, cloudName: string, uploadPreset: string): Promise<string> {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('upload_preset', uploadPreset);
  formData.append('folder', 'kenyaadverts');

  const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
    method: 'POST',
    body: formData,
  });

  if (!res.ok) throw new Error('Cloudinary upload failed');
  const json = await res.json();
  return json.secure_url;
}

/** Writes the site address small in a corner of an ad photo. */
async function applyWatermark(file: File): Promise<File> {
  try {
    const image = await createImageBitmap(file);
    const canvas = document.createElement('canvas');
    canvas.width = image.width;
    canvas.height = image.height;
    const ctx = canvas.getContext('2d')!;
    ctx.drawImage(image, 0, 0);
    const size = Math.max(12, Math.round(image.width * 0.026));
    ctx.font = `600 ${size}px Inter, system-ui, sans-serif`;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'bottom';
    ctx.shadowColor = 'rgba(0,0,0,0.65)';
    ctx.shadowBlur = size * 0.35;
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillText('kenyaadverts.com', image.width - size, image.height - size * 0.8);
    const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/webp', 0.85));
    return blob ? new File([blob], file.name.replace(/\.[^.]+$/, '.webp'), { type: 'image/webp' }) : file;
  } catch {
    return file; // The photo matters more than the mark.
  }
}

async function uploadToR2(file: File, publicUrl: string): Promise<string> {
  const ext = file.name.split('.').pop() || 'webp';
  const filename = `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;

  const { data, error } = await supabase.functions.invoke('r2-presign', {
    body: { filename, contentType: file.type || 'application/octet-stream' },
  });

  if (error) throw new Error(error.message || 'Failed to get R2 presigned URL');
  if (!data?.presignedUrl) throw new Error('Invalid R2 presign response');

  const uploadRes = await fetch(data.presignedUrl, {
    method: 'PUT',
    body: file,
    headers: { 'Content-Type': file.type || 'application/octet-stream' },
  });

  if (!uploadRes.ok) {
    const uploadErrText = await uploadRes.text();
    throw new Error(`R2 upload failed (${uploadRes.status}): ${uploadErrText || 'Unknown error'}`);
  }

  if (data.publicUrl) return data.publicUrl;
  return `${normalizePublicUrl(publicUrl)}/${filename}`;
}

async function uploadWithProvider(file: File, bucket: string, mark = false): Promise<string> {
  // Compress image to WebP (max 1280px, 0.72 quality) before uploading
  let preparedFile = file;
  try {
    preparedFile = await compressImage(file);
  } catch (compressErr) {
    console.warn("Client image compression fallback:", compressErr);
  }

  if (mark) preparedFile = await applyWatermark(preparedFile);

  const settings = await getSettings();
  const provider = settings.storage_provider || 'supabase';

  try {
    if (provider === 'cloudinary' && settings.cloudinary_cloud_name && settings.cloudinary_upload_preset) {
      return await uploadToCloudinary(preparedFile, settings.cloudinary_cloud_name, settings.cloudinary_upload_preset);
    }

    if (provider === 'r2' && settings.r2_public_url) {
      return await uploadToR2(preparedFile, settings.r2_public_url);
    }

  } catch (providerError) {
    console.warn('External storage upload failed, falling back to default storage:', providerError);
  }

  return uploadToSupabase(preparedFile, bucket);
}

export async function uploadFile(file: File, bucket: string = 'ad-images'): Promise<string> {
  return uploadWithProvider(file, bucket);
}

/** Photos of things for sale carry the site address, so copies lead back here. */
export async function uploadAdPhoto(file: File): Promise<string> {
  return uploadWithProvider(file, 'ad-images', true);
}

export async function uploadBanner(file: File): Promise<string> {
  return uploadWithProvider(file, 'banners');
}
