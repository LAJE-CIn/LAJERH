/**
 * Quem pode ser responsável por uma tarefa. A equipe do projeto guarda só nomes, então a conta da pessoa vem:
 *   - do cadastro (e-mail), que só a diretoria lê;
 *   - do perfil da Temporada (uid), que todo membro lê.
 * Sem conta, o nome aparece na tarefa, mas ela não entra em "Minhas tarefas" da pessoa nem vale XP.
 */
import { norm } from './portal';

export interface Assignee { name: string; email: string; uid: string; team: boolean }

const only = (values: string[]) => {
  const found = Array.from(new Set(values.filter(Boolean)));
  return found.length === 1 ? found[0] : ''; // dois homônimos: não dá para saber qual é a conta
};

export function assigneeOptions(team: string[], members: Array<{ name: string; email: string }>, profiles: Array<{ uid: string; name: string }>): Assignee[] {
  const people = new Map<string, { name: string; team: boolean; emails: string[]; uids: string[] }>();
  const add = (raw: string, patch: { team?: boolean; email?: string; uid?: string }) => {
    const name = raw.trim();
    const key = norm(name);
    if (!key) return;
    const person = people.get(key) || { name, team: false, emails: [], uids: [] };
    if (patch.team) person.team = true;
    if (patch.email) person.emails.push(norm(patch.email));
    if (patch.uid) person.uids.push(patch.uid);
    people.set(key, person);
  };
  team.forEach(name => add(name, { team: true }));
  members.forEach(m => add(m.name, { email: m.email }));
  profiles.forEach(p => add(p.name, { uid: p.uid }));
  return [...people.values()]
    .map(p => ({ name: p.name, team: p.team, email: only(p.emails), uid: only(p.uids) }))
    .sort((a, b) => a.name.localeCompare(b.name));
}
