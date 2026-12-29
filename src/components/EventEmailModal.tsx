import { useEffect, useState } from 'react';
import { Copy, Mail, X } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { EMAIL_BATCH, loadActiveMemberEmails, surveyGmailLink } from '../lib/survey';
import { Empty, Loading, btn } from './PortalUI';

export interface EventEmailData { title: string; description: string; duration: string; date: string }

/** O link do Gmail tem limite de tamanho, então a descrição vai resumida. */
const DESCRIPTION_MAX = 600;

function eventEmail(event: EventEmailData) {
  const when = new Date(event.date).toLocaleString('pt-BR', { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  const text = event.description.trim();
  return {
    subject: `[LAJE] Evento: ${event.title}`,
    body: `Olá, membros da LAJE!\n\nTemos um evento no calendário da liga:\n\n` +
      `Evento: ${event.title}\nQuando: ${when}\nDuração: ${event.duration}\n\n` +
      (text ? `${text.length > DESCRIPTION_MAX ? `${text.slice(0, DESCRIPTION_MAX).trimEnd()}…` : text}\n\n` : '') +
      `Veja no portal:\n${window.location.origin}${window.location.pathname}#calendar\n\n` +
      `Esperamos você!\n\n— Liga Acadêmica de Jogos Eletrônicos (LAJE)`,
  };
}

/**
 * Prepara o e-mail do evento no Gmail, com os membros em cópia oculta. Quem envia é a pessoa.
 * São links, e não uma janela aberta pelo código, para o navegador não bloquear.
 */
export default function EventEmailModal({ event, senderEmail, onClose }: { event: EventEmailData; senderEmail: string; onClose: () => void }) {
  const [recipients, setRecipients] = useState<string[] | null>(null);
  const [failed, setFailed] = useState(false);
  const email = eventEmail(event);

  useEffect(() => {
    loadActiveMemberEmails().then(setRecipients).catch(err => { console.error('Falha ao carregar os e-mails', err); setFailed(true); });
  }, []);

  const batches = Array.from({ length: Math.ceil((recipients?.length || 0) / EMAIL_BATCH) }, (_, i) => recipients!.slice(i * EMAIL_BATCH, (i + 1) * EMAIL_BATCH));
  const copy = (value: string, message: string) =>
    navigator.clipboard.writeText(value).then(() => toast.success(message)).catch(() => toast.error('Não consegui copiar.'));

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label="E-mail do evento" className="bg-[var(--color-bg-dark)] border border-[var(--color-ink-faint)] w-full max-w-lg max-h-[90vh] overflow-y-auto p-6 text-left" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between gap-3 mb-2">
          <h3 className="text-lg font-bold text-white">Avisar por e-mail</h3>
          <button type="button" aria-label="Fechar" className="text-gray-400 hover:text-white cursor-pointer" onClick={onClose}><X size={20} /></button>
        </div>
        <p className="text-sm text-gray-400 mb-4">O Gmail abre com a mensagem pronta e os membros em cópia oculta. Confira e clique em Enviar.</p>
        {failed ? <Empty>Não consegui carregar os e-mails dos membros. Tente de novo.</Empty>
          : !recipients ? <Loading>Carregando os e-mails…</Loading>
          : !recipients.length ? <Empty>Nenhum membro ativo com e-mail cadastrado.</Empty> : (
            <div className="space-y-4">
              <div className="border border-[var(--color-ink-faint)] p-4 text-sm text-gray-300">
                <p className="font-bold text-white mb-2 break-words">{email.subject}</p>
                <p className="whitespace-pre-line break-words">{email.body}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                {batches.map((batch, i) => (
                  <a key={batch[0]} className={btn.primary} href={surveyGmailLink(senderEmail, batch, email)} target="_blank" rel="noopener noreferrer">
                    <Mail size={13} /> Abrir no Gmail{batches.length > 1 ? ` (${i + 1} de ${batches.length})` : ''}: {batch.length} {batch.length === 1 ? 'pessoa' : 'pessoas'}
                  </a>
                ))}
                <button type="button" className={btn.ghost} onClick={() => void copy(recipients.join(', '), 'E-mails copiados.')}><Copy size={13} /> Copiar e-mails</button>
                <button type="button" className={btn.ghost} onClick={() => void copy(`${email.subject}\n\n${email.body}`, 'Mensagem copiada.')}><Copy size={13} /> Copiar mensagem</button>
              </div>
              {batches.length > 1 && <p className="text-xs text-gray-400">São {batches.length} mensagens, com até {EMAIL_BATCH} pessoas cada. Envie todas.</p>}
            </div>
          )}
      </div>
    </div>
  );
}
