import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Snackbar,
  TextField,
} from '@mui/material';
import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import type { Language } from './i18n';

type MarkdownWorkspaceProps = {
  editing: boolean;
  setEditing: (editing: boolean) => void;
  t: (text: string) => string;
  draft: string;
  setDraft: (draft: string) => void;
  slug: string;
  language: Language;
  notice: string;
  setNotice: (notice: string) => void;
};

export function MarkdownWorkspace({
  editing,
  setEditing,
  t,
  draft,
  setDraft,
  slug,
  language,
  notice,
  setNotice,
}: MarkdownWorkspaceProps) {
  return (
    <>
      <Dialog open={editing} onClose={() => setEditing(false)} fullWidth maxWidth="md">
        <DialogTitle>{t('Markdown workspace')}</DialogTitle>
        <DialogContent>
          <Alert severity="info" sx={{ mb: 2 }}>
            {t('Experiment here, then download your Markdown. This does not change the source archive.')}
          </Alert>
          <TextField
            fullWidth
            multiline
            minRows={12}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            inputProps={{ 'aria-label': t('Markdown editor'), style: { fontFamily: 'monospace', fontSize: 13 } }}
          />
          <h3>{t('Live preview')}</h3>
          <div className="prose">
            <Markdown remarkPlugins={[remarkGfm]}>{draft}</Markdown>
          </div>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditing(false)}>{t('Close')}</Button>
          <Button
            variant="contained"
            onClick={() => {
              const url = URL.createObjectURL(new Blob([draft], { type: 'text/markdown' }));
              const link = document.createElement('a');
              link.href = url;
              link.download = `${slug}.${language}.md`;
              link.click();
              URL.revokeObjectURL(url);
              setNotice(t('Markdown downloaded'));
            }}
          >
            {t('Download Markdown')}
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar open={!!notice} autoHideDuration={3500} onClose={() => setNotice('')} message={notice} />
    </>
  );
}
