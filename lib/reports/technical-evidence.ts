// Tipos y lógica pura de la evidencia fotográfica de informes técnicos,
// separados de generators.ts a propósito: generators.ts se importa
// dinámicamente desde lib/actions/reports.ts (un archivo "use server"), y
// Next.js exige que TODO lo exportado desde un módulo alcanzable así sea una
// función async - normalizeEvidenceItems es síncrona, así que vive aquí,
// donde también es más fácil de probar de forma aislada (sin arrastrar las
// dependencias pesadas de generators.ts como jsPDF/sharp/exceljs).

export type TechnicalReportEvidenceType = 'BEFORE' | 'AFTER' | 'EVIDENCE';

export type TechnicalReportEvidenceItem = {
  title?: string;
  url?: string | null;
  type?: TechnicalReportEvidenceType;
  // Forma antigua (informes generados antes de este cambio, cuando cada
  // "item" era un par Antes+Después en vez de una foto independiente).
  // Nunca se escribe en informes nuevos - solo se acepta en lectura por si
  // algo llegara a releer un evidence_items histórico, para no perder esas
  // fotos si eso ocurre.
  beforeUrl?: string | null;
  afterUrl?: string | null;
};

export const EVIDENCE_TYPE_LABELS: Record<TechnicalReportEvidenceType, string> = {
  BEFORE: 'Antes',
  AFTER: 'Después',
  EVIDENCE: 'Evidencia',
};

// Normaliza cualquier mezcla de items nuevos ({url, type}) y antiguos
// ({beforeUrl, afterUrl}) a una lista plana de fotos con tipo. Un item
// antiguo con ambas URLs se expande en dos fotos (Antes y Después).
export type NormalizedEvidencePhoto = { title?: string; url: string; type: TechnicalReportEvidenceType };

export function normalizeEvidenceItems(items: TechnicalReportEvidenceItem[]): NormalizedEvidencePhoto[] {
  const photos: NormalizedEvidencePhoto[] = [];
  for (const item of items) {
    if (item.url) {
      photos.push({ title: item.title, url: item.url, type: item.type || 'EVIDENCE' });
      continue;
    }
    if (item.beforeUrl) photos.push({ title: item.title, url: item.beforeUrl, type: 'BEFORE' });
    if (item.afterUrl) photos.push({ title: item.title, url: item.afterUrl, type: 'AFTER' });
  }
  return photos;
}

// Causa raíz confirmada de "las fotografías desaparecen después de guardar"
// (components/technical-report-form.tsx): EvidencePicker sube cada foto a
// Storage de forma asíncrona (fetch + createSignedUrl), y su resultado solo
// llega al estado del formulario padre cuando esa subida TERMINA
// (onUploaded/onLocalFile). Mientras tanto, la vista previa ya se muestra
// (un blob: URL local, instantáneo) aunque el campo url del padre siga
// vacío. Si el usuario pulsa "Generar informe técnico" en esa ventana - más
// probable con conexión lenta/inestable, justo el escenario reportado -, el
// filtro que decide qué fotos viajar las excluía en silencio: ni error, ni
// aviso, el informe se guardaba con menos fotos (o ninguna) de las que el
// usuario veía en pantalla. El fix real es bloquear el envío mientras haya
// una subida en curso (ver anyPhotoUploading en el componente); esta función
// expone esa misma regla en forma pura, para poder probarla sin React/DOM.
export type EvidencePhotoSubmissionState = {
  url: string;
  pendingLocal?: boolean;
  uploading?: boolean;
};

export function hasPendingEvidenceUploads(photos: EvidencePhotoSubmissionState[]): boolean {
  return photos.some((photo) => photo.uploading);
}

// Misma regla que ya usaba el envío: una fila agregada pero sin imagen
// (nunca se seleccionó archivo, o la subida falló y se limpió el preview) no
// debe generar un item de evidencia vacío. No decide si es seguro enviar -
// eso es hasPendingEvidenceUploads(); esto solo decide QUÉ fotos viajan una
// vez que sí es seguro hacerlo.
export function selectEvidencePhotosToSubmit<T extends EvidencePhotoSubmissionState>(photos: T[]): T[] {
  return photos.filter((photo) => photo.url || photo.pendingLocal);
}

// ¿Este informe tiene que pasar por la cola de sincronización en vez de
// enviarse directo al servidor?
//
// Hasta ahora la respuesta era solo "sí si la app se sabe sin conexión", y
// eso dejaba un hueco por el que se perdían fotos en silencio. Una foto puede
// terminar guardada en el dispositivo aunque la app CREA que hay conexión:
// la subida al bucket falla por señal débil y, en vez de descartar la foto,
// EvidencePicker la guarda localmente (ver components/technical-report-form
// .tsx, handleSelect). Si en ese estado el informe se enviara por la rama en
// línea, generateTechnicalReport recibiría ese item sin `evidenceUrl_<n>` y
// lo descartaría: informe generado sin esa foto, sin ningún error visible -
// el mismo desenlace que hasPendingEvidenceUploads() ya existe para evitar.
//
// Vive acá, junto a las otras dos reglas de envío, para poder probarla sin
// React ni DOM.
export function requiresOfflineQueue(photos: EvidencePhotoSubmissionState[], isOnline: boolean): boolean {
  if (!isOnline) return true;
  return photos.some((photo) => photo.pendingLocal);
}

// Tope de fotos de evidencia por informe técnico.
//
// Vive acá, y no en cada lado, porque lo necesitan dos módulos que no pueden
// compartir una constante de otro modo: el formulario (deja de ofrecer
// "Agregar foto" al llegar al tope) y la Server Action que genera el informe
// (recorta `evidenceCount` con este número). lib/actions/technical-reports.ts
// es un archivo "use server", así que no puede EXPORTAR una constante -
// todo lo que exporta debe ser una función async -, pero sí puede importarla.
//
// Que fueran dos números sueltos era una trampa: si el del formulario
// quedaba por encima del de la acción, las fotos sobrantes se descartaban en
// silencio al generar el informe - la persona las veía en pantalla y no
// salían en el PDF.
//
// 24 a pedido de la usuaria. No era un capricho: de los 51 informes reales,
// 14 llegaron exactamente a 12, el tope anterior.
export const MAX_EVIDENCE_ITEMS = 24;
