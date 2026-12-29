import { FormEvent, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { auth } from '../lib/firebase';
import { logAuditAction } from '../lib/audit';
import type { ProjectItem } from '../lib/projects';
import { ProjectRole, ProjectRoles, ROLE_INFO, ROLE_LIMIT, roleOf, saveProjectRoles, withRole } from '../lib/projectRoles';

/** Quem pode editar o projeto. Só aparece para a diretoria, o líder e a diretoria responsável. */
export default function ProjectRolesPanel({ project, roles, members, onChange }: {
  project: ProjectItem;
  roles: ProjectRoles;
  /** Cadastros para sugerir. Fica vazio para quem não é da diretoria, que digita o e-mail. */
  members: Array<{ name: string; email: string }>;
  onChange: (roles: ProjectRoles) => void;
}) {
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<ProjectRole>('tarefas');
  const [saving, setSaving] = useState(false);
  const people = [...roles.editors, ...roles.taskEditors];
  const nameOf = (value: string) => members.find(m => m.email.trim().toLowerCase() === value)?.name || '';

  const save = async (who: string, next: ProjectRole | null) => {
    if (!project.id) return false;
    const updated = withRole(roles, who, next);
    setSaving(true);
    try {
      await saveProjectRoles(project.id, updated, auth.currentUser?.email || '');
      onChange(updated);
      toast.success(next ? `${nameOf(who) || who} agora é ${ROLE_INFO[next].label}.` : 'Permissão retirada.');
      void logAuditAction({
        action: 'Permissão de projeto', targetMemberName: nameOf(who) || who, targetMemberEmail: who,
        details: next ? `Recebeu o perfil "${ROLE_INFO[next].label}" no projeto "${project.name}"` : `Perdeu o perfil no projeto "${project.name}"`,
      });
      return true;
    } catch (err) {
      console.error('Falha ao salvar as permissões do projeto', err);
      toast.error('Não consegui salvar a permissão.');
      return false;
    } finally {
      setSaving(false);
    }
  };

  const add = async (event: FormEvent) => {
    event.preventDefault();
    const who = email.trim().toLowerCase();
    if (!roleOf(roles, who) && people.length >= ROLE_LIMIT) { toast.error(`O limite é de ${ROLE_LIMIT} pessoas por projeto.`); return; }
    if (await save(who, role)) setEmail('');
  };

  return (
    <section>
      <div className="lp-h lp-links-heading"><div><h3>Quem pode editar</h3><p>Use o e-mail com que a pessoa entra no site. Líder e diretoria já podem editar tudo.</p></div></div>
      <form className="lp-form" onSubmit={event => void add(event)}>
        <div className="lp-two">
          <div className="lp-field">
            <label htmlFor="role-email">E-mail da pessoa</label>
            <input id="role-email" type="email" required maxLength={255} list="role-members" value={email} onChange={event => setEmail(event.target.value)} placeholder="pessoa@ufpe.br" />
            <datalist id="role-members">{members.filter(m => m.email).map(m => <option key={m.email} value={m.email}>{m.name}</option>)}</datalist>
          </div>
          <div className="lp-field">
            <label htmlFor="role-kind">Perfil</label>
            <select id="role-kind" value={role} onChange={event => setRole(event.target.value as ProjectRole)}>
              {(Object.keys(ROLE_INFO) as ProjectRole[]).map(id => <option key={id} value={id}>{ROLE_INFO[id].label}</option>)}
            </select>
            <p className="hint">{ROLE_INFO[role].can}</p>
          </div>
        </div>
        <div className="lp-row"><button className="lp-btn primary" type="submit" disabled={saving}><Plus />Dar permissão</button></div>
      </form>
      {people.length ? <div className="lp-people">{people.map(who => (
        <article key={who} className="lp-person" style={{ alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ minWidth: 0, overflowWrap: 'anywhere' }}><b>{nameOf(who) || who}</b>{nameOf(who) && <small>{who}</small>}
            <select aria-label={`Perfil de ${nameOf(who) || who}`} value={roleOf(roles, who) || 'tarefas'} disabled={saving} onChange={event => void save(who, event.target.value as ProjectRole)}>
              {(Object.keys(ROLE_INFO) as ProjectRole[]).map(id => <option key={id} value={id}>{ROLE_INFO[id].label}</option>)}
            </select>
          </div>
          <button className="lp-ib" disabled={saving} onClick={() => void save(who, null)} aria-label={`Tirar a permissão de ${nameOf(who) || who}`} title="Tirar a permissão"><Trash2 /></button>
        </article>
      ))}</div> : <div className="lp-empty"><span>Ninguém recebeu um perfil neste projeto ainda.</span></div>}
    </section>
  );
}
