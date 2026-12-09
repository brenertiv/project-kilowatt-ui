import { useId, useRef, useState } from 'react';
import Autocomplete from '@mui/material/Autocomplete';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';

/** Someone a comment can mention. */
export type CommentPerson = {
  /** Identifies them; a comment's `mentions` hold it. */
  id: string;
  /** Their name, in the Mention @ list and the thread. */
  name: string;
};

/** One comment in a work item's thread. */
export type CommentEntry = {
  /** Identifies the comment. */
  id: string;
  /** Who wrote it, by name. */
  by: string;
  /** When it was written. */
  at: Date;
  /** What it says. */
  text: string;
  /** The people it mentions, by `CommentPerson` id. Default none. */
  mentions?: readonly string[];
  /** Its files, by name. Default none. */
  attachments?: readonly string[];
  /** Written by the system, not a person: “Automated Message”, in secondary text. Default `false`. */
  automated?: boolean;
};

export type CommentComposerProps = {
  /** The people Mention @ offers. */
  people: readonly CommentPerson[];
  /** The person writing, left out of Mention @. Default none. */
  me?: string;
  /** A save is under way: Save is disabled. Default `false`. */
  busy?: boolean;
  /** Saves the comment: its text, the ids it mentions and its files' names. Return `true` when it went through, which clears the composer. */
  onSave: (text: string, mentions: string[], files: string[]) => Promise<boolean> | boolean;
};

/**
 * A new comment: its text, the people it mentions (Mention @, whom it notifies) and its files, with Cancel and Save.
 * Save is the caller's write; the composer clears when it goes through and keeps what was written when it doesn't.
 *
 * @summary A work item's new comment, with the people it mentions and its files.
 * @import import { CommentComposer } from 'src/components/Comments';
 */
export function CommentComposer({ people, me, busy = false, onSave }: CommentComposerProps) {
  const [text, setText] = useState('');
  const [mentions, setMentions] = useState<CommentPerson[]>([]);
  const [files, setFiles] = useState<string[]>([]);
  const picker = useRef<HTMLInputElement>(null);
  const clear = () => {
    setText('');
    setMentions([]);
    setFiles([]);
  };
  const empty = !text.trim() && files.length === 0;
  const save = async () => {
    if (empty) return;
    if (await onSave(text.trim(), mentions.map((m) => m.id), files)) clear();
  };
  return (
    <Stack sx={{ gap: 1.5 }}>
      <TextField label="Add Comment" value={text} onChange={(event) => setText(event.target.value)} multiline minRows={2} />
      <Autocomplete
        multiple
        options={people.filter((person) => person.id !== me)}
        getOptionLabel={(person) => person.name}
        isOptionEqualToValue={(a, b) => a.id === b.id}
        // Keyed by id: two people can share a name.
        getOptionKey={(person) => person.id}
        value={mentions}
        onChange={(_, next) => setMentions(next)}
        renderInput={(params) => <TextField {...params} label="Mention @" helperText="Each person mentioned is notified." />}
      />
      <Stack direction="row" sx={{ gap: 1, alignItems: 'center', flexWrap: 'wrap' }}>
        <Button onClick={() => picker.current?.click()}>Files</Button>
        <input
          ref={picker}
          hidden
          multiple
          type="file"
          onChange={(event) => {
            setFiles([...new Set([...files, ...Array.from(event.target.files ?? []).map((file) => file.name)])]);
            // The same file can be picked again after it's removed.
            event.target.value = '';
          }}
        />
        {files.map((file) => (
          <Chip key={file} label={file} onDelete={() => setFiles(files.filter((f) => f !== file))} />
        ))}
        <Box sx={{ flexGrow: 1 }} />
        <Button onClick={clear} disabled={!text && files.length === 0 && mentions.length === 0}>
          Cancel
        </Button>
        <Button variant="contained" onClick={save} disabled={busy || empty}>
          Save
        </Button>
      </Stack>
    </Stack>
  );
}

const when = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });

export type CommentListProps = {
  /** The thread, in any order: it shows newest first. */
  comments: readonly CommentEntry[];
  /** Everyone a comment may mention, to name its mentions. Default none: a mention shows its id. */
  people?: readonly CommentPerson[];
};

/**
 * A work item's thread, newest first: each comment's text, whom it mentions, its files, and who wrote it and when; an
 * automated entry in secondary text. With none, it says so.
 *
 * @summary A work item's comments, newest first.
 * @import import { CommentList } from 'src/components/Comments';
 */
export function CommentList({ comments, people = [] }: CommentListProps) {
  if (comments.length === 0) {
    return (
      <Typography variant="body2" color="textSecondary">
        No comments yet.
      </Typography>
    );
  }
  const nameOf = (id: string) => people.find((person) => person.id === id)?.name ?? id;
  const newestFirst = [...comments].sort((a, b) => b.at.getTime() - a.at.getTime());
  return (
    <Stack component="ol" aria-label="Comments" sx={{ gap: 1.5, m: 0, p: 0, listStyle: 'none' }}>
      {newestFirst.map((comment) => (
        <Box component="li" key={comment.id}>
          <Typography variant="body2" color={comment.automated ? 'textSecondary' : 'textPrimary'} sx={{ whiteSpace: 'pre-wrap' }}>
            {comment.text}
          </Typography>
          {comment.mentions?.length ? (
            <Typography variant="caption" component="p">
              Mentioned {comment.mentions.map(nameOf).join(', ')}
            </Typography>
          ) : null}
          {comment.attachments?.length ? (
            <Stack direction="row" sx={{ gap: 0.5, flexWrap: 'wrap', my: 0.5 }}>
              {comment.attachments.map((file) => (
                <Chip key={file} variant="outlined" label={file} />
              ))}
            </Stack>
          ) : null}
          <Typography variant="caption" component="p" color="textSecondary">
            {comment.automated ? 'Automated Message' : comment.by}, <time dateTime={comment.at.toISOString()}>{when.format(comment.at)}</time>
          </Typography>
        </Box>
      ))}
    </Stack>
  );
}

export type CommentsProps = CommentComposerProps & {
  /** The thread, in any order: it shows newest first. */
  comments: readonly CommentEntry[];
};

/**
 * A work item's comments, the last section of its drawer: the heading with the count, the composer (the comment, the
 * people it mentions with Mention @, its files), then the thread, newest first. A mention notifies the person
 * mentioned. `CommentComposer` and `CommentList` are its two parts, for a drawer that lays them out itself.
 *
 * @summary A work item's comments: a composer with mentions and files, then the thread, newest first.
 * @import import { Comments } from 'src/components/Comments';
 */
export function Comments({ comments, people, me, busy, onSave }: CommentsProps) {
  const headingId = useId();
  return (
    <Stack component="section" aria-labelledby={headingId} sx={{ gap: 1.5 }}>
      <Typography id={headingId} variant="subtitle1" component="h3">
        Comments ({new Intl.NumberFormat().format(comments.length)})
      </Typography>
      <CommentComposer people={people} me={me} busy={busy} onSave={onSave} />
      <CommentList comments={comments} people={people} />
    </Stack>
  );
}
