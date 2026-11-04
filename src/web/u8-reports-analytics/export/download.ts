// Browser download of one finished file (W35 step 4): an object URL, a temporary <a download>
// click, and the URL revoked shortly after (revoking in the same task can cancel the download
// in some browsers). Called only once the whole Blob exists, so a failed export never starts
// a download (NFR6.67).
export const REVOKE_DELAY_MS = 1_000;

export function downloadBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.rel = 'noopener';
  link.style.display = 'none';
  document.body.appendChild(link);
  try {
    link.click();
  } finally {
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), REVOKE_DELAY_MS);
  }
}
