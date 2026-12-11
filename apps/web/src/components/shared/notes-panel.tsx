import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Send, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import type { Note } from '@/types';
import { api, errorMessage } from '@/lib/api';
import { timeAgo } from '@/lib/format';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/input';
import { EmptyState } from './states';

export function NotesPanel({
  notes,
  target,
  invalidateKeys,
  canDelete = () => true,
}: {
  notes: Note[] | undefined;
  target: { contactId?: string; companyId?: string; leadId?: string; dealId?: string };
  invalidateKeys: ReadonlyArray<readonly unknown[]>;
  canDelete?: (note: Note) => boolean;
}) {
  const [body, setBody] = useState('');
  const queryClient = useQueryClient();

  const createNote = useMutation({
    mutationFn: (text: string) => api.post('/notes', { body: text, ...target }),
    onSuccess: () => {
      setBody('');
      invalidateKeys.forEach((key) => queryClient.invalidateQueries({ queryKey: key }));
      toast.success('Note added');
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const deleteNote = useMutation({
    mutationFn: (id: string) => api.delete(`/notes/${id}`),
    onSuccess: () => {
      invalidateKeys.forEach((key) => queryClient.invalidateQueries({ queryKey: key }));
      toast.success('Note deleted');
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Textarea
          value={body}
          onChange={(event) => setBody(event.target.value)}
          placeholder="Write a note for your team…"
          rows={3}
          onKeyDown={(event) => {
            if ((event.metaKey || event.ctrlKey) && event.key === 'Enter' && body.trim()) {
              createNote.mutate(body.trim());
            }
          }}
        />
        <div className="flex items-center justify-between">
          <p className="text-[11px] text-muted-foreground">⌘ + Enter to save</p>
          <Button size="sm" disabled={!body.trim() || createNote.isPending} onClick={() => createNote.mutate(body.trim())}>
            <Send className="h-3.5 w-3.5" />
            Add note
          </Button>
        </div>
      </div>

      {!notes || notes.length === 0 ? (
        <EmptyState title="No notes yet" description="Notes are visible to the whole team." className="py-8" />
      ) : (
        <ul className="space-y-3">
          {notes.map((note) => (
            <li key={note.id} className="group rounded-lg border border-border bg-muted/30 p-3">
              <div className="flex items-start justify-between gap-2">
                <p className="whitespace-pre-line text-[13px] leading-relaxed text-foreground">{note.body}</p>
                {canDelete(note) && (
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    className="shrink-0 opacity-0 transition-opacity group-hover:opacity-100"
                    aria-label="Delete note"
                    onClick={() => deleteNote.mutate(note.id)}
                  >
                    <Trash2 className="h-3.5 w-3.5 text-muted-foreground" />
                  </Button>
                )}
              </div>
              <p className="mt-1.5 text-[11px] text-muted-foreground">
                {note.author?.name ?? 'Unknown'} · {timeAgo(note.createdAt)}
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
