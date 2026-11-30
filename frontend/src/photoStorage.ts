// Same database/store contract as the participant prototype. Files stay out of localStorage.
let connection: Promise<IDBDatabase> | undefined;
function open() {
  if (!connection) connection = new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('travelsplit-photos', 1);
    request.onupgradeneeded = () => { if (!request.result.objectStoreNames.contains('photos')) request.result.createObjectStore('photos', { keyPath: 'id' }); };
    request.onsuccess = () => { request.result.onversionchange = () => { request.result.close(); connection = undefined; }; resolve(request.result); };
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(Error('Хранилище фото занято другой вкладкой. Закройте её и попробуйте снова.'));
  }).catch(error => { connection = undefined; throw error; });
  return connection;
}
export async function putPhoto(id: string, blob: Blob) {
  const db = await open();
  return new Promise<void>((resolve, reject) => {
    const transaction = db.transaction('photos', 'readwrite');
    transaction.objectStore('photos').put({ id, blob });
    transaction.oncomplete = () => resolve();
    transaction.onerror = transaction.onabort = () => reject(transaction.error || Error('Не удалось сохранить фото.'));
  });
}
export async function readPhoto(id: string) {
  const db = await open();
  return new Promise<Blob | null>((resolve, reject) => {
    const request = db.transaction('photos', 'readonly').objectStore('photos').get(id);
    request.onsuccess = () => resolve(request.result?.blob || null);
    request.onerror = () => reject(request.error);
  });
}
export async function removePhotos(ids: string[]) {
  const db = await open();
  return new Promise<void>((resolve, reject) => {
    const transaction = db.transaction('photos', 'readwrite');
    ids.forEach(id => transaction.objectStore('photos').delete(id));
    transaction.oncomplete = () => resolve();
    transaction.onerror = transaction.onabort = () => reject(transaction.error || Error('Не удалось удалить файлы.'));
  });
}
export async function validatePhoto(file: File) {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size <= 0 || file.size > 10 * 1024 * 1024) throw Error(`${file.name}: нужен JPG, PNG или WebP до 10 МБ.`);
  try {
    const bitmap = await createImageBitmap(file);
    const valid = bitmap.width > 0 && bitmap.height > 0 && bitmap.width * bitmap.height <= 64_000_000;
    bitmap.close();
    if (!valid) throw Error();
  } catch { throw Error(`${file.name}: изображение повреждено или превышает 64 мегапикселя.`); }
}
