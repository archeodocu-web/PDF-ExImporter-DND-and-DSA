/* Save without blob navigation in the Foundry desktop client. */
export function isDesktopClient() {
  const ua = globalThis.navigator?.userAgent || '';
  return /Electron|FoundryVTT|Foundry Virtual Tabletop/i.test(ua)
    || Boolean(globalThis.process?.versions?.electron || globalThis.game?.data?.isElectron);
}

export function saveMessage(result) {
  if (result.status === 'saved') return `Datei gespeichert: ${result.filename}`;
  if (result.status === 'download') return `Browser-Download gestartet: ${result.filename}. Bitte den Download im Browser prüfen.`;
  if (result.status === 'cancelled') return 'Speichern abgebrochen.';
  return result.message || 'Datei konnte nicht gespeichert werden.';
}

export async function saveFile(filename, type, produce) {
  let handle;
  // The OS picker must be invoked directly in the original click handler,
  // BEFORE asynchronous template loading or PDF generation consumes activation.
  if (typeof globalThis.showSaveFilePicker === 'function') {
    try {
      handle = await globalThis.showSaveFilePicker({
        suggestedName: filename,
        startIn: 'downloads',
        types: [{description: type === 'application/pdf' ? 'PDF-Datei' : 'JSON-Datei', accept: {[type]: [type === 'application/pdf' ? '.pdf' : '.json']}}]
      });
    } catch (error) {
      if (error?.name === 'AbortError') return {status:'cancelled', filename};
      throw new Error('Der Dateispeicherdialog konnte nicht geöffnet werden. Öffne dieselbe Foundry-Welt in Chrome oder Edge und wiederhole den Export. (' + (error?.message || error) + ')');
    }
  } else if (isDesktopClient()) {
    // Never hand a blob: URL to the operating system in this client.
    throw new Error('Dieser Foundry-Desktopclient stellt keinen direkten Dateispeicherdialog bereit. Bitte dieselbe Welt in Chrome oder Edge öffnen und exportieren. Keine zusätzliche App erforderlich.');
  }
  const result = await produce();
  const bytes = result?.pdf ?? result;
  const warnings = result?.warnings ?? [];
  if (bytes == null) throw new Error('Keine Dateidaten erzeugt.');
  if (handle) {
    const writable = await handle.createWritable();
    try {
      await writable.write(new Blob([bytes], {type}));
      await writable.close();
    } catch (error) {
      try { await writable.abort(); } catch (_) { /* preserve original error */ }
      throw error;
    }
    // Read back the saved file. Do not report success for a truncated or altered write.
    const expected = new Uint8Array(await new Blob([bytes], {type}).arrayBuffer());
    const actual = new Uint8Array(await (await handle.getFile()).arrayBuffer());
    if (expected.length !== actual.length || expected.some((v,i)=>v!==actual[i]))
      throw new Error('Dateiprüfung fehlgeschlagen: Gespeicherte Datei stimmt nicht mit dem Export überein.');
    return {status:'saved', filename:handle.name || filename, warnings};
  }
  // Normal browsers without File System Access (e.g. Firefox) can download
  // via an anchor. Keep it detached so Foundry's delegated link handlers do
  // not receive the click. No claim that the file has been saved.
  const url = URL.createObjectURL(new Blob([bytes], {type}));
  try {
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    anchor.click();
  } catch (error) {
    URL.revokeObjectURL(url);
    throw error;
  }
  setTimeout(() => URL.revokeObjectURL(url), 60000);
  return {status:'download', filename, warnings};
}
