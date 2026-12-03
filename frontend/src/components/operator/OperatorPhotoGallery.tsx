import { useContext, useEffect, useState } from 'react';
import { newAuth } from '@/lib/auth_new';
import { API_URL } from '@/config/api';
import { Button } from '@/components/ui/button';
import { Dialog, DialogTrigger, DialogPortal, DialogOverlay, DialogClose, DialogTitle } from '@/components/ui/dialog';
import { Content } from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { LanguageContext } from '@/i18n/LanguageContext.logic';
import { operatorPhotoCopy } from '@/i18n/operatorPhotoCopy';

export type OperatorPhoto = { asset_id: string; name?: string; category?: string };

export const OperatorPhotoPreview = ({ photo, index = 0, headers }: { photo: OperatorPhoto; index?: number; headers?: () => HeadersInit }) => {
  const language = useContext(LanguageContext)?.language ?? 'ru';
  const [unnamed, open, loadFailed, loading, close, enlarged] = operatorPhotoCopy[language];
  const [url, setUrl] = useState('');
  const [failed, setFailed] = useState(false);
  const [expanded, setExpanded] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    let objectUrl = '';
    setUrl('');
    setFailed(false);
    const token = newAuth.getToken();
    fetch(`${API_URL}/api/media-intelligence/photos/${encodeURIComponent(photo.asset_id)}/file?variant=preview`, {
      headers: headers ? headers() : token ? { Authorization: `Bearer ${token}` } : undefined,
      signal: controller.signal,
    }).then(async response => {
      if (!response.ok) throw new Error(String(response.status));
      const blob = await response.blob();
      if (controller.signal.aborted) return;
      objectUrl = URL.createObjectURL(blob);
      setUrl(objectUrl);
    }).catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => { controller.abort(); if (objectUrl) URL.revokeObjectURL(objectUrl); };
  }, [photo.asset_id, headers]);
  const number = new Intl.NumberFormat(language).format(index + 1);
  const label = `${number}. ${photo.name || unnamed}`;
  return (
    <figure className="min-w-0 space-y-2">
      <Dialog open={expanded} onOpenChange={setExpanded}>
        <DialogTrigger asChild>
          <button type="button" disabled={!url} aria-label={`${open}: ${photo.name || number}`} className="flex aspect-square w-full items-center justify-center overflow-hidden rounded-lg bg-muted ring-1 ring-border enabled:cursor-zoom-in focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
            {url ? <img src={url} alt={label} className="h-full w-full object-contain" onError={() => { setUrl(''); setFailed(true); setExpanded(false); }} />
              : <span role="status" className="p-3 text-center text-xs text-muted-foreground">{failed ? loadFailed : loading}</span>}
          </button>
        </DialogTrigger>
        {url && <DialogPortal>
          <DialogOverlay />
          <Content aria-describedby={undefined} className="fixed left-1/2 top-1/2 z-50 w-[calc(100%-2rem)] max-w-6xl -translate-x-1/2 -translate-y-1/2 rounded-lg border bg-background p-4 shadow-lg">
            <div className="mb-3 flex items-center justify-between gap-3">
              <DialogTitle className="min-w-0 break-words text-sm">{label}</DialogTitle>
              <DialogClose asChild><Button variant="outline" size="icon" className="h-11 w-11 shrink-0" aria-label={close}><X className="h-5 w-5" /></Button></DialogClose>
            </div>
            <img src={url} alt={`${enlarged}: ${photo.name || number}`} className="h-[75dvh] w-full object-contain" />
          </Content>
        </DialogPortal>}
      </Dialog>
      <figcaption className="break-words text-xs text-muted-foreground">{label}</figcaption>
    </figure>
  );
};

export const OperatorPhotoGallery = ({ photos }: { photos: OperatorPhoto[] }) => {
  const language = useContext(LanguageContext)?.language ?? 'ru';
  const [, , , , , , gallery, instructions, range, previous, next] = operatorPhotoCopy[language];
  const [page, setPage] = useState(0);
  const pageSize = 9;
  const pageCount = Math.ceil(photos.length / pageSize);
  const currentPage = Math.min(page, Math.max(0, pageCount - 1));
  const start = currentPage * pageSize;
  if (!photos.length) return null;
  const numbers = new Intl.NumberFormat(language);
  const visibleRange = `${numbers.format(start + 1)}–${numbers.format(Math.min(start + pageSize, photos.length))}`;
  const pageStatus = range.replace('{range}', visibleRange).replace('{total}', numbers.format(photos.length));
  return (
  <section aria-label={gallery} className="space-y-3">
    <p className="text-sm text-slate-600">{instructions}</p>
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
      {photos.slice(start, start + pageSize).map((photo, index) => <OperatorPhotoPreview key={photo.asset_id} photo={photo} index={start + index} />)}
    </div>
    <div className="flex flex-wrap items-center gap-3">
      <span role="status" className="text-sm text-slate-600">{pageStatus}</span>
      {pageCount > 1 && <>
        <Button variant="outline" disabled={currentPage === 0} onClick={() => setPage(currentPage - 1)}>{previous}</Button>
        <Button variant="outline" disabled={currentPage + 1 >= pageCount} onClick={() => setPage(currentPage + 1)}>{next}</Button>
      </>}
    </div>
  </section>
  );
};
